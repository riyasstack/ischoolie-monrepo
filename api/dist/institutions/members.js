"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.assertOwnImage = assertOwnImage;
exports.workspaceInfo = workspaceInfo;
exports.updateProfile = updateProfile;
exports.setOfficialAccount = setOfficialAccount;
exports.requestMembership = requestMembership;
exports.inviteMember = inviteMember;
exports.respondMembership = respondMembership;
exports.listMembers = listMembers;
exports.reviewMember = reviewMember;
exports.setMemberRoles = setMemberRoles;
exports.setMemberStatus = setMemberStatus;
exports.auditLog = auditLog;
const drizzle_orm_1 = require("drizzle-orm");
const t = __importStar(require("../db/schema"));
const api_error_1 = require("../common/api-error");
const graph_1 = require("../social/graph");
const posts_1 = require("../social/posts");
const institutions_1 = require("@ischoolie/shared/institutions");
const access_1 = require("./access");
const REOPENABLE = ["REJECTED", "DECLINED", "REVOKED", "LEFT"];
const home = (id) => `/workspace/institution/${id}`;
const isExpired = (m) => m.status === "ACTIVE" && !!m.expiresAt && m.expiresAt <= new Date();
/** Serializes changes to who runs an institution, so two requests can't remove the last owner. */
const lockInstitution = (tx, id) => tx.execute((0, drizzle_orm_1.sql) `SELECT "id" FROM "Institution" WHERE "id" = ${id} FOR UPDATE`);
async function assertOwnerRemains(tx, institutionId) {
    const [{ n }] = (await tx
        .select({ n: (0, drizzle_orm_1.count)() })
        .from(t.institutionMembership)
        .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.institutionMembership.institutionId, institutionId), (0, access_1.activeMembership)(), (0, drizzle_orm_1.sql) `EXISTS (SELECT 1 FROM ${t.institutionRoleGrant} g WHERE g."membershipId" = ${t.institutionMembership.id} AND g.role = 'OWNER')`)));
    if (!Number(n))
        throw (0, api_error_1.invalid)("An institution needs at least one owner. Make someone else an owner first.");
}
/** Roles that carry institution-wide access can only be granted by someone who manages roles. */
function assertMayGrant(a, roles) {
    if ((0, institutions_1.permissionsOf)(roles).size && !(0, access_1.can)(a, "institution.roles.manage"))
        throw (0, api_error_1.forbidden)("Only an institution owner can grant roles with institution-wide access.");
}
/** Institution images (logo, cover) must be the person's own uploads for that purpose. */
async function assertOwnImage(s, ids) {
    for (const id of ids) {
        if (!id)
            continue;
        const [m] = await s.tx
            .select({ id: t.mediaAsset.id })
            .from(t.mediaAsset)
            .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.mediaAsset.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.eq)(t.mediaAsset.id, id), (0, drizzle_orm_1.eq)(t.mediaAsset.ownerId, s.ctx.actor.id), (0, drizzle_orm_1.eq)(t.mediaAsset.scope, "INSTITUTION")))
            .limit(1);
        if (!m)
            throw (0, api_error_1.invalid)("Upload the image again.");
    }
}
async function setRoleGrants(s, institutionId, membershipId, roles) {
    await s.tx
        .delete(t.institutionRoleGrant)
        .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.institutionRoleGrant.membershipId, membershipId), roles.length ? (0, drizzle_orm_1.notInArray)(t.institutionRoleGrant.role, [...roles]) : undefined));
    if (roles.length) {
        await s.tx
            .insert(t.institutionRoleGrant)
            .values(roles.map((role) => ({ workspaceId: s.ctx.workspace.id, institutionId, membershipId, role, grantedById: s.ctx.actor.id })))
            .onConflictDoNothing();
    }
}
async function endAccess(tx, membershipId) {
    await tx.delete(t.institutionRoleGrant).where((0, drizzle_orm_1.eq)(t.institutionRoleGrant.membershipId, membershipId));
    await tx.update(t.teacherAssignment).set({ endedAt: new Date() }).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.teacherAssignment.membershipId, membershipId), (0, drizzle_orm_1.isNull)(t.teacherAssignment.endedAt)));
}
const membershipOf = (s, institutionId, userId) => s.tx
    .select()
    .from(t.institutionMembership)
    .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.institutionMembership.institutionId, institutionId), (0, drizzle_orm_1.eq)(t.institutionMembership.userId, userId)))
    .limit(1)
    .then((r) => r[0]);
/** A guarded status change: only from the status we read (someone else may have acted first). */
const updateFrom = (s, id, from, data) => s.tx
    .update(t.institutionMembership)
    .set({ ...data, updatedAt: new Date() })
    .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.institutionMembership.id, id), Array.isArray(from) ? (0, drizzle_orm_1.inArray)(t.institutionMembership.status, from) : (0, drizzle_orm_1.eq)(t.institutionMembership.status, from)));
// ------------------------------------------------------------------ workspace & profile
async function workspaceInfo(s, institutionId) {
    const a = await (0, access_1.staffAccess)(s, institutionId);
    const i = (await s.tx.query.institution.findFirst({ where: (0, drizzle_orm_1.eq)(t.institution.id, institutionId), with: { officialUser: { columns: { id: true, handle: true } } } }));
    const years = await s.tx
        .select({ id: t.academicYear.id, name: t.academicYear.name, isCurrent: t.academicYear.isCurrent })
        .from(t.academicYear)
        .where((0, drizzle_orm_1.eq)(t.academicYear.institutionId, institutionId))
        .orderBy((0, drizzle_orm_1.desc)(t.academicYear.startsOn));
    return {
        id: i.id, slug: i.slug, name: i.name, type: i.type, status: i.status, legalName: i.legalName, city: i.city, state: i.state, country: i.country,
        logoUrl: (0, graph_1.mediaUrl)(i.logoMediaId), coverUrl: (0, graph_1.mediaUrl)(i.coverMediaId),
        profile: {
            description: i.description, website: i.website, publicEmail: i.publicEmail, publicPhone: i.publicPhone, programsOffered: i.programsOffered ?? [],
            acceptsStaffRequests: i.acceptsStaffRequests, acceptsEnrollmentClaims: i.acceptsEnrollmentClaims,
        },
        official: i.officialUser ? { handle: i.officialUser.handle, mine: i.officialUser.id === s.ctx.actor.id } : null,
        verifiedAt: i.verifiedAt.toISOString(),
        years,
        membershipId: a.membershipId,
        roles: a.roles,
        permissions: [...a.permissions],
        classTeacherOf: [...a.classes].filter(([, k]) => k.has("CLASS_TEACHER")).map(([id]) => id),
        teaches: a.classes.size,
    };
}
async function updateProfile(s, institutionId, data) {
    const a = await (0, access_1.staffAccess)(s, institutionId, { write: true });
    (0, access_1.need)(a, "institution.profile.update");
    const [now] = await s.tx.select({ logoMediaId: t.institution.logoMediaId, coverMediaId: t.institution.coverMediaId }).from(t.institution).where((0, drizzle_orm_1.eq)(t.institution.id, institutionId));
    await assertOwnImage(s, [data.logoMediaId !== now.logoMediaId ? data.logoMediaId : null, data.coverMediaId !== now.coverMediaId ? data.coverMediaId : null]);
    await s.tx.update(t.institution).set({ ...data, updatedAt: new Date() }).where((0, drizzle_orm_1.eq)(t.institution.id, institutionId));
    await (0, access_1.record)(s.tx, s.ctx, { institutionId, action: "profile.update", target: ["institution", institutionId], summary: "Updated the public profile" });
    return workspaceInfo(s, institutionId);
}
/**
 * The institution's official iSchoolie account: its posts appear on the institution page and it
 * carries the verified badge. People can only link the account they are signed in with.
 */
async function setOfficialAccount(s, institutionId, link) {
    const a = await (0, access_1.staffAccess)(s, institutionId, { write: true });
    (0, access_1.need)(a, "institution.profile.update");
    const [taken] = link
        ? await s.tx
            .select({ id: t.institution.id })
            .from(t.institution)
            .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.institution.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.eq)(t.institution.officialUserId, s.ctx.actor.id), (0, drizzle_orm_1.ne)(t.institution.id, institutionId)))
            .limit(1)
        : [];
    if (taken)
        throw new api_error_1.ApiError("CONFLICT", "Your account already represents another institution.");
    await s.tx.update(t.institution).set({ officialUserId: link ? s.ctx.actor.id : null, updatedAt: new Date() }).where((0, drizzle_orm_1.eq)(t.institution.id, institutionId));
    await (0, access_1.record)(s.tx, s.ctx, {
        institutionId,
        action: link ? "official_account.link" : "official_account.unlink",
        target: ["user", s.ctx.actor.id],
        summary: link ? `Made @${s.ctx.actor.handle} the official account` : "Removed the official account",
    });
    return workspaceInfo(s, institutionId);
}
// ------------------------------------------------------------------ joining
async function requestMembership(s, slug, data) {
    await s.limit(`inst-join:${s.ctx.actor.id}`, 20, 86400, "You’ve sent many requests today. Try again tomorrow.");
    const [inst] = await s.tx.select().from(t.institution).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.institution.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.eq)(t.institution.slug, slug), (0, drizzle_orm_1.eq)(t.institution.status, "VERIFIED"))).limit(1);
    if (!inst)
        throw (0, api_error_1.notFound)("That institution");
    if (!inst.acceptsStaffRequests)
        throw (0, api_error_1.forbidden)("This institution adds staff by invitation only.");
    const old = await membershipOf(s, inst.id, s.ctx.actor.id);
    const fields = { ...data, status: "REQUESTED", invitedById: null, reviewedById: null, reviewNote: "", endedAt: null, expiresAt: null };
    let id;
    if (!old) {
        id = (0, posts_1.rid)();
        await s.tx.insert(t.institutionMembership).values({ id, workspaceId: s.ctx.workspace.id, institutionId: inst.id, userId: s.ctx.actor.id, ...fields, updatedAt: new Date() });
    }
    else {
        if (!isExpired(old) && !REOPENABLE.includes(old.status))
            throw new api_error_1.ApiError("CONFLICT", old.status === "INVITED" ? "You already have an invitation. Accept it from your workspaces." : "You already have a membership or request here.");
        id = old.id;
        (0, access_1.changed)(await updateFrom(s, id, old.status, fields));
        // Whatever access the person had before has ended; a new approval decides again.
        await endAccess(s.tx, id);
    }
    const reviewers = await (0, access_1.staffWith)(s.tx, inst.id, "institution.members.approve");
    await (0, access_1.record)(s.tx, s.ctx, {
        institutionId: inst.id,
        action: "membership.request",
        target: ["membership", id],
        summary: `${data.professionalName} asked to join as ${data.title}`,
        notify: [
            ...reviewers.map((userId) => ({ userId, text: `New staff request at ${inst.name}`, href: `${home(inst.id)}/members` })),
            { userId: s.ctx.actor.id, text: `Your request to join ${inst.name} was sent.`, href: "/workspace" },
        ],
    });
    return { status: "REQUESTED" };
}
async function inviteMember(s, institutionId, d) {
    const a = await (0, access_1.staffAccess)(s, institutionId, { write: true });
    (0, access_1.need)(a, "institution.members.invite");
    assertMayGrant(a, d.roles);
    await s.limit(`inst-invite:${institutionId}`, 200, 86400, "This institution has sent many invitations today. Try again tomorrow.");
    const [user] = await s.tx.select().from(t.user).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.user.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.eq)(t.user.handleLower, d.handle.toLowerCase()))).limit(1);
    if (!user || user.suspended)
        throw (0, api_error_1.notFound)("That iSchoolie account");
    const expiresAt = d.expiresOn ? new Date(`${d.expiresOn}T23:59:59Z`) : null;
    if (expiresAt && expiresAt <= new Date())
        throw (0, api_error_1.invalid)("Choose an end date in the future.");
    const old = await membershipOf(s, institutionId, user.id);
    const fields = { status: "INVITED", title: d.title, invitedById: s.ctx.actor.id, reviewedById: s.ctx.actor.id, reviewNote: "", endedAt: null, expiresAt };
    let id;
    if (!old) {
        id = (0, posts_1.rid)();
        await s.tx.insert(t.institutionMembership).values({ id, workspaceId: s.ctx.workspace.id, institutionId, userId: user.id, ...fields, updatedAt: new Date() });
    }
    else {
        if (!isExpired(old) && !REOPENABLE.includes(old.status))
            throw new api_error_1.ApiError("CONFLICT", old.status === "REQUESTED" ? `@${user.handle} already asked to join. Review their request instead.` : `@${user.handle} already has a membership or invitation.`);
        id = old.id;
        (0, access_1.changed)(await updateFrom(s, id, old.status, fields));
        await endAccess(s.tx, id);
    }
    await setRoleGrants(s, institutionId, id, d.roles);
    await (0, access_1.record)(s.tx, s.ctx, {
        institutionId,
        action: "membership.invite",
        target: ["membership", id],
        summary: `Invited @${user.handle} as ${d.title}`,
        notify: [{ userId: user.id, text: `${a.institution.name} invited you to join its staff.`, href: "/workspace" }],
    });
    return listMembers(s, institutionId);
}
/** The person themself: accept or decline an invitation, cancel a request, or leave. */
async function respondMembership(s, membershipId, action) {
    const m = await s.tx.query.institutionMembership.findFirst({
        where: (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.institutionMembership.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.eq)(t.institutionMembership.id, membershipId), (0, drizzle_orm_1.eq)(t.institutionMembership.userId, s.ctx.actor.id)),
        with: { institution: { columns: { id: true, name: true, status: true } }, user: { columns: { displayName: true } } },
    });
    if (!m)
        throw (0, api_error_1.notFound)("That membership");
    const inst = m.institution;
    if (action === "accept" && inst.status !== "VERIFIED")
        throw (0, api_error_1.forbidden)("This institution isn’t verified right now.");
    const { from, to, verb } = {
        accept: { from: "INVITED", to: "ACTIVE", verb: "accepted the invitation" },
        decline: { from: "INVITED", to: "DECLINED", verb: "declined the invitation" },
        cancel: { from: "REQUESTED", to: "LEFT", verb: "withdrew their request" },
        leave: { from: "ACTIVE", to: "LEFT", verb: "left" },
    }[action];
    await lockInstitution(s.tx, inst.id);
    const now = new Date();
    // Who reviews requests, asked before leaving (the database function answers only for members).
    const admins = action === "cancel" ? [] : await (0, access_1.staffWith)(s.tx, inst.id, "institution.members.approve");
    (0, access_1.changed)(await updateFrom(s, m.id, from, to === "ACTIVE" ? { status: to, startedAt: now, endedAt: null } : { status: to, endedAt: now }));
    if (to !== "ACTIVE")
        await endAccess(s.tx, m.id);
    if (action === "leave")
        await assertOwnerRemains(s.tx, inst.id);
    await (0, access_1.record)(s.tx, s.ctx, {
        institutionId: inst.id,
        action: `membership.${action}`,
        target: ["membership", m.id],
        summary: `${m.user.displayName} ${verb}`,
        notify: admins.filter((u) => u !== s.ctx.actor.id).map((userId) => ({ userId, text: `${m.user.displayName} ${verb} (${inst.name}).`, href: `${home(inst.id)}/members` })),
    });
    return { status: to };
}
// ------------------------------------------------------------------ managing staff
async function listMembers(s, institutionId) {
    const a = await (0, access_1.staffAccess)(s, institutionId);
    (0, access_1.need)(a, "institution.members.read");
    const rows = await s.tx.query.institutionMembership.findMany({
        where: (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.institutionMembership.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.eq)(t.institutionMembership.institutionId, institutionId)),
        with: { user: graph_1.userCard, roles: { columns: { role: true } } },
        orderBy: [(0, drizzle_orm_1.desc)(t.institutionMembership.createdAt)],
        limit: 1000,
    });
    const review = (0, access_1.can)(a, "institution.members.approve");
    return rows.map((m) => ({
        id: m.id,
        user: (0, graph_1.toUserDTO)(m.user),
        status: isExpired(m) ? "EXPIRED" : m.status,
        title: m.title,
        professionalName: m.professionalName,
        subjects: m.subjects ?? [],
        // What applicants wrote about themselves is for the people who decide.
        application: review ? { qualifications: m.qualifications, experience: m.experience, message: m.message, note: m.reviewNote } : null,
        roles: m.roles.map((r) => r.role).filter((r) => r in institutions_1.ROLE_TEMPLATES),
        startedAt: m.startedAt?.toISOString() ?? null,
        expiresOn: (0, access_1.day)(m.expiresAt),
        isMe: m.userId === s.ctx.actor.id,
    }));
}
async function targetMember(s, a, membershipId) {
    const m = await s.tx.query.institutionMembership.findFirst({
        where: (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.institutionMembership.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.eq)(t.institutionMembership.institutionId, a.institution.id), (0, drizzle_orm_1.eq)(t.institutionMembership.id, membershipId)),
        with: { roles: true, user: { columns: { displayName: true } } },
    });
    if (!m)
        throw (0, api_error_1.notFound)("That member");
    if (m.userId === s.ctx.actor.id)
        throw (0, api_error_1.forbidden)("You can’t change your own membership. Ask another administrator.");
    if (m.roles.some((r) => r.role === "OWNER") && !(0, access_1.can)(a, "institution.roles.manage"))
        throw (0, api_error_1.forbidden)("Only an owner can change another owner’s membership.");
    return m;
}
async function reviewMember(s, institutionId, membershipId, d) {
    const a = await (0, access_1.staffAccess)(s, institutionId, { write: true });
    (0, access_1.need)(a, "institution.members.approve");
    assertMayGrant(a, d.roles);
    const m = await targetMember(s, a, membershipId);
    (0, access_1.changed)(await updateFrom(s, m.id, "REQUESTED", {
        status: d.approve ? "ACTIVE" : "REJECTED",
        reviewedById: s.ctx.actor.id,
        reviewNote: d.note,
        ...(d.approve ? { startedAt: new Date(), endedAt: null } : { endedAt: new Date() }),
    }));
    if (d.approve)
        await setRoleGrants(s, institutionId, m.id, d.roles);
    await (0, access_1.record)(s.tx, s.ctx, {
        institutionId,
        action: d.approve ? "membership.approve" : "membership.reject",
        target: ["membership", m.id],
        summary: `${d.approve ? "Approved" : "Rejected"} ${m.user.displayName}’s request`,
        notify: [{ userId: m.userId, text: d.approve ? `You’re now a member of ${a.institution.name}.` : `${a.institution.name} didn’t approve your request to join.`, href: d.approve ? home(institutionId) : "/workspace" }],
    });
    return listMembers(s, institutionId);
}
async function setMemberRoles(s, institutionId, membershipId, roles) {
    const a = await (0, access_1.staffAccess)(s, institutionId, { write: true });
    (0, access_1.need)(a, "institution.roles.manage");
    const m = await targetMember(s, a, membershipId);
    if (!["ACTIVE", "INVITED"].includes(m.status))
        throw (0, api_error_1.invalid)("Only current members can hold roles.");
    await lockInstitution(s.tx, institutionId);
    await setRoleGrants(s, institutionId, m.id, roles);
    await assertOwnerRemains(s.tx, institutionId);
    const label = roles.map((r) => institutions_1.ROLE_TEMPLATES[r].label).join(", ") || "no roles";
    await (0, access_1.record)(s.tx, s.ctx, {
        institutionId,
        action: "membership.roles",
        target: ["membership", m.id],
        summary: `Changed ${m.user.displayName}’s roles to ${label}`,
        notify: m.status === "ACTIVE" ? [{ userId: m.userId, text: `Your roles at ${a.institution.name} changed.`, href: home(institutionId) }] : [],
    });
    return listMembers(s, institutionId);
}
async function setMemberStatus(s, institutionId, membershipId, action, note) {
    const a = await (0, access_1.staffAccess)(s, institutionId, { write: true });
    (0, access_1.need)(a, "institution.members.revoke");
    const m = await targetMember(s, a, membershipId);
    const { from, to, done } = {
        suspend: { from: ["ACTIVE"], to: "SUSPENDED", done: "suspended" },
        reinstate: { from: ["SUSPENDED"], to: "ACTIVE", done: "reinstated" },
        revoke: { from: ["ACTIVE", "SUSPENDED", "INVITED"], to: "REVOKED", done: "ended" },
    }[action];
    await lockInstitution(s.tx, institutionId);
    (0, access_1.changed)(await updateFrom(s, m.id, from, { status: to, reviewedById: s.ctx.actor.id, reviewNote: note, ...(to === "REVOKED" ? { endedAt: new Date() } : {}) }));
    if (to === "REVOKED")
        await endAccess(s.tx, m.id);
    await assertOwnerRemains(s.tx, institutionId);
    await (0, access_1.record)(s.tx, s.ctx, {
        institutionId,
        action: `membership.${action}`,
        target: ["membership", m.id],
        summary: `${m.user.displayName}’s membership was ${done}${note ? `: ${note}` : ""}`,
        notify: [{ userId: m.userId, text: `Your membership at ${a.institution.name} was ${done}.`, href: "/workspace" }],
    });
    return listMembers(s, institutionId);
}
async function auditLog(s, institutionId, cursor) {
    const a = await (0, access_1.staffAccess)(s, institutionId);
    (0, access_1.need)(a, "institution.audit.read");
    const rows = await s.tx
        .select()
        .from(t.auditEvent)
        .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.auditEvent.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.eq)(t.auditEvent.institutionId, institutionId), cursor ? (0, drizzle_orm_1.lt)(t.auditEvent.createdAt, new Date(cursor)) : undefined))
        .orderBy((0, drizzle_orm_1.desc)(t.auditEvent.createdAt))
        .limit(50);
    const names = await (0, access_1.namesOf)(s, rows.map((r) => r.actorId));
    return {
        // "institution.*" actions are iSchoolie's decisions; its reviewers aren't named.
        items: rows.map((r) => ({ id: r.id, action: r.action, summary: r.summary, by: r.action.startsWith("institution.") ? "iSchoolie" : (names.get(r.actorId) ?? "Former member"), createdAt: r.createdAt.toISOString() })),
        nextCursor: rows.length === 50 ? rows[49].createdAt.toISOString() : null,
    };
}
//# sourceMappingURL=members.js.map