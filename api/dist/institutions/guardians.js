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
exports.requestGuardian = requestGuardian;
exports.studentConsent = studentConsent;
exports.listGuardianLinks = listGuardianLinks;
exports.inviteGuardian = inviteGuardian;
exports.issueGuardianCode = issueGuardianCode;
exports.decideGuardian = decideGuardian;
exports.revokeGuardian = revokeGuardian;
exports.acceptGuardian = acceptGuardian;
exports.addGuardianEvidence = addGuardianEvidence;
exports.leaveGuardian = leaveGuardian;
exports.guardianWorkspace = guardianWorkspace;
const drizzle_orm_1 = require("drizzle-orm");
const t = __importStar(require("../db/schema"));
const api_error_1 = require("../common/api-error");
const graph_1 = require("../social/graph");
const posts_1 = require("../social/posts");
const institutions_1 = require("@ischoolie/shared/institutions");
const access_1 = require("./access");
const classroom_1 = require("./classroom");
const files_1 = require("./files");
const consent = (tx, ctx, l, party, granted) => tx.insert(t.consentEvent).values({ id: (0, posts_1.rid)(), workspaceId: ctx.workspace.id, institutionId: l.institutionId, guardianLinkId: l.id, userId: ctx.actor.id, party, granted, version: institutions_1.CONSENT_VERSION });
const linkFrom = (s, where, data) => s.tx.update(t.guardianLink).set({ ...data, updatedAt: new Date() }).where((0, drizzle_orm_1.and)(...where));
// ------------------------------------------------------------------ student
/** The student asks their institution to invite a guardian. Nothing is shared yet. */
async function requestGuardian(s, institutionId, d) {
    const st = await (0, classroom_1.myStudentRecord)(s, institutionId);
    const [{ n }] = (await s.tx.select({ n: (0, drizzle_orm_1.count)() }).from(t.guardianLink).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.guardianLink.studentId, st.id), (0, drizzle_orm_1.notInArray)(t.guardianLink.status, ["REJECTED", "REVOKED"]))));
    if (Number(n) >= 6)
        throw (0, api_error_1.invalid)("A student can have up to 6 guardian links.");
    const l = { id: (0, posts_1.rid)(), institutionId };
    await s.tx.insert(t.guardianLink).values({ ...l, workspaceId: s.ctx.workspace.id, studentId: st.id, status: "REQUESTED", requestedById: s.ctx.actor.id, studentConsentAt: new Date(), updatedAt: new Date(), ...d });
    await consent(s.tx, s.ctx, l, "student", true);
    const staff = await (0, access_1.staffWith)(s.tx, institutionId, "institution.guardians.review");
    await (0, access_1.record)(s.tx, s.ctx, {
        institutionId,
        action: "guardian.request",
        target: ["guardian_link", l.id],
        summary: "A student asked to add a guardian",
        notify: staff.map((userId) => ({ userId, text: `New guardian request at ${st.institution.name}`, href: `/workspace/institution/${institutionId}/guardians` })),
    });
    return { ok: true };
}
/** A student agrees to a link, or (adults only) withdraws, which ends the guardian's access. */
async function studentConsent(s, institutionId, linkId, granted) {
    const st = await (0, classroom_1.myStudentRecord)(s, institutionId);
    const [l] = await s.tx.select().from(t.guardianLink).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.guardianLink.id, linkId), (0, drizzle_orm_1.eq)(t.guardianLink.studentId, st.id), (0, drizzle_orm_1.notInArray)(t.guardianLink.status, ["REJECTED", "REVOKED"]))).limit(1);
    if (!l)
        throw (0, api_error_1.notFound)("That guardian link");
    if (!granted && !(0, institutions_1.isAdult)(st.birthDate))
        throw (0, api_error_1.forbidden)("Ask your institution to change a guardian link.");
    (0, access_1.changed)(await linkFrom(s, [(0, drizzle_orm_1.eq)(t.guardianLink.id, l.id), (0, drizzle_orm_1.eq)(t.guardianLink.status, l.status)], granted ? { studentConsentAt: new Date() } : { studentConsentAt: null, status: "REVOKED", codeHash: null }));
    await consent(s.tx, s.ctx, l, "student", granted);
    await (0, access_1.record)(s.tx, s.ctx, {
        institutionId,
        action: granted ? "guardian.student_consent" : "guardian.student_withdraw",
        target: ["guardian_link", l.id],
        summary: granted ? "A student agreed to a guardian link" : "A student ended a guardian link",
        notify: !granted && l.guardianId ? [{ userId: l.guardianId, text: `Your guardian access at ${st.institution.name} ended.`, href: "/workspace" }] : [],
    });
    return { ok: true };
}
// ------------------------------------------------------------------ institution
async function reviewer(s, institutionId, write = true) {
    const a = await (0, access_1.staffAccess)(s, institutionId, { write });
    (0, access_1.need)(a, "institution.guardians.review");
    return a;
}
async function listGuardianLinks(s, institutionId) {
    await reviewer(s, institutionId, false);
    const rows = await s.tx.query.guardianLink.findMany({
        where: (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.guardianLink.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.eq)(t.guardianLink.institutionId, institutionId)),
        with: { student: { columns: { fullName: true, admissionNo: true, birthDate: true } }, guardian: graph_1.userCard, files: { columns: { id: true, name: true } } },
        orderBy: [(0, drizzle_orm_1.desc)(t.guardianLink.createdAt)],
        limit: 300,
    });
    return rows.map((l) => ({
        id: l.id, status: l.status, guardianName: l.guardianName, relationship: l.relationship, phone: l.phone, email: l.email,
        student: { name: l.student.fullName, admissionNo: l.student.admissionNo, adult: (0, institutions_1.isAdult)(l.student.birthDate) },
        guardian: l.guardian ? (0, graph_1.toUserDTO)(l.guardian) : null,
        files: l.files, contactMethod: l.contactMethod, relationshipMethod: l.relationshipMethod, studentConsented: !!l.studentConsentAt, scopes: l.scopes ?? [],
        codePending: !!l.codeHash && !!l.codeExpiresAt && l.codeExpiresAt > new Date(), createdAt: l.createdAt.toISOString(),
    }));
}
/** Invites a guardian for one student, or approves a student's request, with a one-time code. */
async function inviteGuardian(s, institutionId, d) {
    await reviewer(s, institutionId);
    const [st] = await s.tx
        .select({ id: t.studentRecord.id })
        .from(t.studentRecord)
        .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.studentRecord.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.eq)(t.studentRecord.institutionId, institutionId), (0, drizzle_orm_1.eq)(t.studentRecord.id, d.studentId), (0, drizzle_orm_1.eq)(t.studentRecord.status, "ACTIVE")))
        .limit(1);
    if (!st)
        throw (0, api_error_1.notFound)("That student");
    const c = (0, access_1.newCode)();
    const id = (0, posts_1.rid)();
    await s.tx.insert(t.guardianLink).values({ id, workspaceId: s.ctx.workspace.id, institutionId, status: "INVITED", requestedById: s.ctx.actor.id, codeHash: c.hash, codeExpiresAt: c.expiresAt, updatedAt: new Date(), ...d });
    await (0, access_1.record)(s.tx, s.ctx, { institutionId, action: "guardian.invite", target: ["guardian_link", id], summary: "Invited a guardian" });
    return { code: c.code, expiresAt: c.expiresAt.toISOString() };
}
async function issueGuardianCode(s, institutionId, linkId) {
    await reviewer(s, institutionId);
    const c = (0, access_1.newCode)();
    (0, access_1.changed)(await linkFrom(s, [(0, drizzle_orm_1.eq)(t.guardianLink.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.eq)(t.guardianLink.institutionId, institutionId), (0, drizzle_orm_1.eq)(t.guardianLink.id, linkId), (0, drizzle_orm_1.inArray)(t.guardianLink.status, ["REQUESTED", "INVITED"])], { status: "INVITED", codeHash: c.hash, codeExpiresAt: c.expiresAt }), "This invitation can’t be sent again.");
    await (0, access_1.record)(s.tx, s.ctx, { institutionId, action: "guardian.issue_code", target: ["guardian_link", linkId], summary: "Issued a guardian invitation code" });
    return { code: c.code, expiresAt: c.expiresAt.toISOString() };
}
async function decideGuardian(s, institutionId, linkId, d) {
    const a = await reviewer(s, institutionId);
    const l = await s.tx.query.guardianLink.findFirst({
        where: (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.guardianLink.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.eq)(t.guardianLink.institutionId, institutionId), (0, drizzle_orm_1.eq)(t.guardianLink.id, linkId)),
        with: { student: true },
    });
    if (!l)
        throw (0, api_error_1.notFound)("That guardian link");
    if (l.guardianId === s.ctx.actor.id)
        throw (0, api_error_1.forbidden)("You can’t review your own guardian link.");
    const now = new Date();
    if (d.action === "reject") {
        (0, access_1.changed)(await linkFrom(s, [(0, drizzle_orm_1.eq)(t.guardianLink.id, l.id), (0, drizzle_orm_1.inArray)(t.guardianLink.status, ["REQUESTED", "INVITED", "PENDING_REVIEW"])], {
            status: "REJECTED",
            codeHash: null,
            reviewedById: s.ctx.actor.id,
            reviewMessage: d.message,
        }));
    }
    else {
        if (!l.contactVerifiedAt && !d.contactConfirmed)
            throw (0, api_error_1.invalid)("Confirm the guardian’s contact first: call the number or write to the address on the official record.");
        if (!d.relationshipMethod)
            throw (0, api_error_1.invalid)("Say how you validated the relationship. A matching name or phone number isn’t enough.");
        if (!(0, institutions_1.studentAllowsGuardian)(l.student.birthDate, l.studentConsentAt))
            throw (0, api_error_1.invalid)("This student is an adult (or their birth date isn’t recorded), so they must agree first.");
        (0, access_1.changed)(await linkFrom(s, [(0, drizzle_orm_1.eq)(t.guardianLink.id, l.id), (0, drizzle_orm_1.eq)(t.guardianLink.status, "PENDING_REVIEW"), (0, drizzle_orm_1.isNotNull)(t.guardianLink.guardianId)], {
            status: "ACTIVE",
            relationshipMethod: d.relationshipMethod,
            scopes: d.scopes,
            reviewedById: s.ctx.actor.id,
            reviewMessage: d.message,
            ...(l.contactVerifiedAt ? {} : { contactMethod: "callback", contactVerifiedAt: now }),
        }), "The guardian hasn’t accepted the invitation yet.");
    }
    const ok = d.action === "approve";
    await (0, access_1.record)(s.tx, s.ctx, {
        institutionId,
        action: `guardian.${d.action}`,
        target: ["guardian_link", l.id],
        summary: ok ? "Approved a guardian link" : "Rejected a guardian link",
        notify: l.guardianId
            ? [{ userId: l.guardianId, text: ok ? `${a.institution.name} approved your guardian access.` : `${a.institution.name} didn’t approve your guardian request.`, href: ok ? `/workspace/guardian/${l.id}` : "/workspace" }]
            : [],
    });
    return listGuardianLinks(s, institutionId);
}
async function revokeGuardian(s, institutionId, linkId) {
    const a = await reviewer(s, institutionId);
    const [before] = await s.tx.select({ guardianId: t.guardianLink.guardianId }).from(t.guardianLink).where((0, drizzle_orm_1.eq)(t.guardianLink.id, linkId)).limit(1);
    (0, access_1.changed)(await linkFrom(s, [(0, drizzle_orm_1.eq)(t.guardianLink.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.eq)(t.guardianLink.institutionId, institutionId), (0, drizzle_orm_1.eq)(t.guardianLink.id, linkId), (0, drizzle_orm_1.eq)(t.guardianLink.status, "ACTIVE")], {
        status: "REVOKED",
        codeHash: null,
    }));
    await (0, access_1.record)(s.tx, s.ctx, {
        institutionId,
        action: "guardian.revoke",
        target: ["guardian_link", linkId],
        summary: "Revoked a guardian link",
        notify: [{ userId: before.guardianId, text: `Your guardian access at ${a.institution.name} ended.`, href: "/workspace" }],
    });
    return listGuardianLinks(s, institutionId);
}
// ------------------------------------------------------------------ guardian
async function acceptGuardian(s, d) {
    await s.limit(`guardian-code:${s.ctx.actor.id}`, 10, 3600, "Too many attempts. Try again in an hour.");
    const codeHash = (0, access_1.hashCode)(d.code);
    // Opens one door: the database now shows this person the one invitation whose code they typed.
    await s.tx.execute((0, drizzle_orm_1.sql) `SELECT set_config('app.guardian_code_hash', ${codeHash}, true)`);
    const l = await s.tx.query.guardianLink.findFirst({
        where: (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.guardianLink.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.eq)(t.guardianLink.codeHash, codeHash), (0, drizzle_orm_1.eq)(t.guardianLink.status, "INVITED"), (0, drizzle_orm_1.gt)(t.guardianLink.codeExpiresAt, new Date()), (0, drizzle_orm_1.sql) `EXISTS (SELECT 1 FROM ${t.institution} i WHERE i.id = ${t.guardianLink.institutionId} AND i.status = 'VERIFIED')`),
        with: { student: { columns: { userId: true } }, institution: { columns: { name: true } } },
    });
    if (!l)
        throw (0, api_error_1.invalid)("That code isn’t valid or has expired. Ask the institution for a new one.");
    if (l.student.userId === s.ctx.actor.id)
        throw (0, api_error_1.invalid)("This code is for your guardian. They need to enter it in their own account.");
    const now = new Date();
    // The sign-in provider has confirmed this address; the number on record is never matched.
    const account = s.ctx.session;
    const emailMatches = !!l.email && !!account?.emailVerified && account.email?.toLowerCase() === l.email;
    (0, access_1.changed)(await linkFrom(s, [(0, drizzle_orm_1.eq)(t.guardianLink.id, l.id), (0, drizzle_orm_1.eq)(t.guardianLink.status, "INVITED"), (0, drizzle_orm_1.eq)(t.guardianLink.codeHash, codeHash)], {
        status: "PENDING_REVIEW",
        guardianId: s.ctx.actor.id,
        relationship: d.relationship,
        guardianConsentAt: now,
        codeHash: null,
        codeExpiresAt: null,
        ...(emailMatches ? { contactMethod: "email", contactVerifiedAt: now } : {}),
    }));
    await consent(s.tx, s.ctx, l, "guardian", true);
    const staff = await (0, access_1.staffWith)(s.tx, l.institutionId, "institution.guardians.review");
    await (0, access_1.record)(s.tx, s.ctx, {
        institutionId: l.institutionId,
        action: "guardian.accept",
        target: ["guardian_link", l.id],
        summary: "A guardian accepted an invitation",
        notify: staff.filter((u) => u !== s.ctx.actor.id).map((userId) => ({ userId, text: `A guardian link at ${l.institution.name} is ready to verify.`, href: `/workspace/institution/${l.institutionId}/guardians` })),
    });
    return { id: l.id, status: "PENDING_REVIEW" };
}
async function addGuardianEvidence(s, storage, linkId, file) {
    const [l] = await s.tx
        .select()
        .from(t.guardianLink)
        .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.guardianLink.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.eq)(t.guardianLink.id, linkId), (0, drizzle_orm_1.eq)(t.guardianLink.guardianId, s.ctx.actor.id), (0, drizzle_orm_1.eq)(t.guardianLink.status, "PENDING_REVIEW")))
        .limit(1);
    if (!l)
        throw (0, api_error_1.notFound)("That guardian link");
    const [{ n }] = (await s.tx.select({ n: (0, drizzle_orm_1.count)() }).from(t.privateFile).where((0, drizzle_orm_1.eq)(t.privateFile.guardianLinkId, l.id)));
    if (Number(n) >= 5)
        throw (0, api_error_1.invalid)("You can attach up to 5 documents.");
    await (0, files_1.savePrivateFile)(s, storage, file, { guardianLinkId: l.id }, "relationship");
    return { ok: true };
}
/** The guardian withdraws consent: access ends and so does the link. */
async function leaveGuardian(s, linkId) {
    const [l] = await s.tx
        .select()
        .from(t.guardianLink)
        .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.guardianLink.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.eq)(t.guardianLink.id, linkId), (0, drizzle_orm_1.eq)(t.guardianLink.guardianId, s.ctx.actor.id), (0, drizzle_orm_1.inArray)(t.guardianLink.status, ["PENDING_REVIEW", "ACTIVE"])))
        .limit(1);
    (0, access_1.changed)(await linkFrom(s, [(0, drizzle_orm_1.eq)(t.guardianLink.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.eq)(t.guardianLink.id, linkId), (0, drizzle_orm_1.eq)(t.guardianLink.guardianId, s.ctx.actor.id), (0, drizzle_orm_1.inArray)(t.guardianLink.status, ["PENDING_REVIEW", "ACTIVE"])], { status: "REVOKED" }));
    await consent(s.tx, s.ctx, l, "guardian", false);
    await (0, access_1.record)(s.tx, s.ctx, { institutionId: l.institutionId, action: "guardian.withdraw", target: ["guardian_link", linkId], summary: "A guardian withdrew their consent" });
    return { ok: true };
}
/** One child, limited to the scopes the institution approved for this guardian. */
async function guardianWorkspace(s, linkId) {
    const l = await (0, classroom_1.myGuardianLink)(s, linkId);
    const classId = l.student.enrollments[0]?.classId ?? null;
    const scopes = l.scopes ?? [];
    const has = (x) => scopes.includes(x);
    const cls = classId && has("CLASS") ? await (0, classroom_1.classSummary)(s, l.institutionId, classId) : null;
    const announcements = has("ANNOUNCEMENTS") ? await (0, classroom_1.announcementsFor)(s, l.institutionId, { classIds: classId ? [classId] : [], audiences: ["PUBLIC", "MEMBERS"] }) : null;
    const resources = classId && has("RESOURCES") ? await (0, classroom_1.resourcesFor)(s, l.institutionId, classId) : null;
    return {
        id: l.id,
        student: { fullName: l.student.fullName },
        relationship: l.relationship,
        institution: { slug: l.institution.slug, name: l.institution.name },
        class: cls && { label: cls.label, year: cls.year, teachers: cls.teachers.map((x) => ({ kind: x.kind, name: x.name, subject: x.subject })) },
        announcements,
        resources,
        scopes,
    };
}
//# sourceMappingURL=guardians.js.map