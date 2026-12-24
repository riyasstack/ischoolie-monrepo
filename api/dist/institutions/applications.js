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
exports.createApplication = createApplication;
exports.updateApplication = updateApplication;
exports.addEvidence = addEvidence;
exports.removeEvidence = removeEvidence;
exports.submitApplication = submitApplication;
exports.withdrawApplication = withdrawApplication;
exports.getApplication = getApplication;
exports.reviewQueue = reviewQueue;
exports.assignReview = assignReview;
exports.addReviewNote = addReviewNote;
exports.sendBack = sendBack;
exports.approveApplication = approveApplication;
exports.platformInstitutions = platformInstitutions;
exports.setInstitutionStatus = setInstitutionStatus;
const drizzle_orm_1 = require("drizzle-orm");
const t = __importStar(require("../db/schema"));
const api_error_1 = require("../common/api-error");
const graph_1 = require("../social/graph");
const posts_1 = require("../social/posts");
const institutions_1 = require("@ischoolie/shared/institutions");
const access_1 = require("./access");
const files_1 = require("./files");
const members_1 = require("./members");
const EDITABLE = ["DRAFT", "MORE_INFO", "REJECTED"];
const CLOSED = ["APPROVED", "WITHDRAWN"];
const RESERVED_SLUGS = new Set(["register", "verification", "applications"]);
async function event(db, ctx, e) {
    await db.insert(t.verificationEvent).values({ id: (0, posts_1.rid)(), workspaceId: ctx.workspace.id, actorId: ctx.actor.id, ...e });
}
async function mine(s, id) {
    const [a] = await s.tx
        .select()
        .from(t.institutionApplication)
        .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.institutionApplication.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.eq)(t.institutionApplication.id, id), (0, drizzle_orm_1.eq)(t.institutionApplication.applicantId, s.ctx.actor.id)))
        .limit(1);
    if (!a)
        throw (0, api_error_1.notFound)("That application");
    return a;
}
async function editable(s, id) {
    const a = await mine(s, id);
    if (!EDITABLE.includes(a.status))
        throw (0, api_error_1.invalid)("This application is being reviewed and can’t be changed right now.");
    return a;
}
const appFrom = (s, id, from, data, extra) => s.tx
    .update(t.institutionApplication)
    .set({ ...data, updatedAt: new Date() })
    .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.institutionApplication.id, id), Array.isArray(from) ? (0, drizzle_orm_1.inArray)(t.institutionApplication.status, from) : (0, drizzle_orm_1.eq)(t.institutionApplication.status, from), extra));
// ------------------------------------------------------------------ applicant
async function createApplication(s, input) {
    await s.limit(`inst-apply:${s.ctx.actor.id}`, 10, 86400, "You’ve started several applications today. Try again tomorrow.");
    let claim = null;
    if (input.institutionSlug) {
        claim =
            (await s.tx
                .select({ id: t.institution.id, name: t.institution.name })
                .from(t.institution)
                .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.institution.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.eq)(t.institution.slug, input.institutionSlug), (0, drizzle_orm_1.ne)(t.institution.status, "REVOKED")))
                .limit(1))[0] ?? null;
        if (!claim)
            throw (0, api_error_1.notFound)("That institution");
    }
    const [draft] = await s.tx
        .select({ id: t.institutionApplication.id })
        .from(t.institutionApplication)
        .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.institutionApplication.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.eq)(t.institutionApplication.applicantId, s.ctx.actor.id), (0, drizzle_orm_1.eq)(t.institutionApplication.status, "DRAFT"), claim ? (0, drizzle_orm_1.eq)(t.institutionApplication.institutionId, claim.id) : (0, drizzle_orm_1.sql) `${t.institutionApplication.institutionId} IS NULL`))
        .limit(1);
    if (draft)
        return { id: draft.id };
    const id = (0, posts_1.rid)();
    await s.tx.insert(t.institutionApplication).values({
        id,
        workspaceId: s.ctx.workspace.id,
        applicantId: s.ctx.actor.id,
        updatedAt: new Date(),
        ...(claim ? { kind: "OWNERSHIP_CLAIM", institutionId: claim.id, name: claim.name } : {}),
    });
    return { id };
}
async function updateApplication(s, id, data) {
    const a = await editable(s, id);
    if (data.logoMediaId && data.logoMediaId !== a.logoMediaId)
        await (0, members_1.assertOwnImage)(s, [data.logoMediaId]);
    (0, access_1.changed)(await appFrom(s, id, a.status, data));
    return getApplication(s, id);
}
async function addEvidence(s, storage, id, file, kind) {
    await editable(s, id);
    if (!(kind in institutions_1.EVIDENCE_KINDS))
        throw (0, api_error_1.invalid)("Choose what this document shows.");
    const [{ n }] = (await s.tx.select({ n: (0, drizzle_orm_1.count)() }).from(t.privateFile).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.privateFile.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.eq)(t.privateFile.applicationId, id))));
    if (Number(n) >= 10)
        throw (0, api_error_1.invalid)("You can attach up to 10 documents.");
    await (0, files_1.savePrivateFile)(s, storage, file, { applicationId: id }, kind);
    return getApplication(s, id);
}
async function removeEvidence(s, storage, id, fileId) {
    await editable(s, id);
    const [f] = await s.tx.select().from(t.privateFile).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.privateFile.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.eq)(t.privateFile.id, fileId), (0, drizzle_orm_1.eq)(t.privateFile.applicationId, id))).limit(1);
    if (!f)
        throw (0, api_error_1.notFound)("That document");
    await (0, files_1.deletePrivateFile)(s, storage, f);
    return getApplication(s, id);
}
const host = (url) => (URL.canParse(url) ? new URL(url).hostname.replace(/^www\./, "") : "");
/** Possible duplicates: through rls.similar_institutions (applicants can't see suspended institutions directly). */
async function duplicates(s, a) {
    if (a.kind === "OWNERSHIP_CLAIM")
        return { institutions: [], applications: [] };
    const names = [a.name, a.legalName].filter(Boolean);
    const site = host(a.website);
    const institutions = (await s.tx.execute((0, drizzle_orm_1.sql) `SELECT * FROM rls.similar_institutions(ARRAY[${drizzle_orm_1.sql.join(names.length ? names.map((x) => (0, drizzle_orm_1.sql) `${x}`) : [(0, drizzle_orm_1.sql) `NULL`], (0, drizzle_orm_1.sql) `, `)}]::text[], ${site})`)).rows;
    const applications = await s.tx
        .select({ id: t.institutionApplication.id, name: t.institutionApplication.name, city: t.institutionApplication.city })
        .from(t.institutionApplication)
        .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.institutionApplication.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.ne)(t.institutionApplication.id, a.id), (0, drizzle_orm_1.inArray)(t.institutionApplication.status, ["SUBMITTED", "UNDER_REVIEW", "MORE_INFO"]), (0, drizzle_orm_1.sql) `lower(${t.institutionApplication.name}) = lower(${a.name})`))
        .limit(5);
    return { institutions, applications };
}
async function submitApplication(s, id, input) {
    const a = await editable(s, id);
    const missing = Object.entries(institutions_1.APPLICATION_REQUIRED)
        .filter(([k]) => !String(a[k]).trim())
        .map(([, label]) => label);
    if (missing.length)
        throw (0, api_error_1.invalid)(`Fill in: ${missing.join(", ")}.`, { missing });
    const [{ n }] = (await s.tx.select({ n: (0, drizzle_orm_1.count)() }).from(t.privateFile).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.privateFile.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.eq)(t.privateFile.applicationId, id))));
    if (!Number(n))
        throw (0, api_error_1.invalid)("Attach at least one verification document.");
    const same = (await duplicates(s, a)).institutions;
    if (same.length && !input.notDuplicate)
        throw new api_error_1.ApiError("CONFLICT", "An institution like this is already on iSchoolie. Request ownership of it, or confirm yours is different.", { institutions: same });
    const now = new Date();
    (0, access_1.changed)(await appFrom(s, id, a.status, { status: "SUBMITTED", submittedAt: now, acknowledgedAt: now, reviewerId: null }));
    await event(s.tx, s.ctx, { applicationId: id, action: a.status === "DRAFT" ? "submitted" : "resubmitted" });
    const reviewers = (await (0, access_1.platformStaff)(s.tx)).filter((u) => u !== a.applicantId);
    await (0, access_1.record)(s.tx, s.ctx, {
        action: "application.submit",
        target: ["application", id],
        summary: `Submitted the application for ${a.name}`,
        notify: [
            { userId: a.applicantId, text: `Your application for ${a.name} was submitted. iSchoolie will review it.`, href: `/institutions/applications/${id}` },
            ...reviewers.map((userId) => ({ userId, text: `New institution application: ${a.name}`, href: `/admin/institutions/${id}` })),
        ],
    });
    return getApplication(s, id);
}
async function withdrawApplication(s, id) {
    const a = await mine(s, id);
    (0, access_1.changed)(await s.tx
        .update(t.institutionApplication)
        .set({ status: "WITHDRAWN", updatedAt: new Date() })
        .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.institutionApplication.id, id), (0, drizzle_orm_1.notInArray)(t.institutionApplication.status, [...CLOSED]))), "This application is already closed.");
    await event(s.tx, s.ctx, { applicationId: id, action: "withdrawn" });
    await (0, access_1.record)(s.tx, s.ctx, { action: "application.withdraw", target: ["application", id], summary: `Withdrew the application for ${a.name}` });
    return getApplication(s, id);
}
/** The applicant's own view, or a platform reviewer's (with internal notes and duplicate checks). */
async function getApplication(s, id) {
    const a = await s.tx.query.institutionApplication.findFirst({
        where: (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.institutionApplication.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.eq)(t.institutionApplication.id, id)),
        with: {
            applicant: { columns: { displayName: true, handle: true } },
            institution: { columns: { id: true, slug: true, name: true, status: true } },
            files: { orderBy: [(0, drizzle_orm_1.asc)(t.privateFile.createdAt)] },
            events: { orderBy: [(0, drizzle_orm_1.asc)(t.verificationEvent.createdAt)] },
        },
    });
    const reviewer = a && a.applicantId !== s.ctx.actor.id ? await (0, access_1.platformRole)(s) : null;
    if (!a || (a.applicantId !== s.ctx.actor.id && !reviewer))
        throw (0, api_error_1.notFound)("That application");
    if (reviewer && a.status === "DRAFT")
        throw (0, api_error_1.notFound)("That application");
    const names = reviewer ? await (0, access_1.namesOf)(s, [a.reviewerId, ...a.events.map((e) => e.actorId)]) : null;
    const { files, events, logoMediaId, reviewerId, institution, ...fields } = a;
    return {
        ...fields,
        acknowledgedAt: fields.acknowledgedAt?.toISOString() ?? null,
        submittedAt: fields.submittedAt?.toISOString() ?? null,
        decidedAt: fields.decidedAt?.toISOString() ?? null,
        createdAt: fields.createdAt.toISOString(),
        updatedAt: fields.updatedAt.toISOString(),
        logoMediaId,
        logoUrl: (0, graph_1.mediaUrl)(logoMediaId),
        institution: institution && (a.kind === "OWNERSHIP_CLAIM" || a.status === "APPROVED") ? institution : null,
        files: files.map((f) => ({ id: f.id, name: f.name, kind: f.kind, bytes: f.bytes })),
        events: events
            .filter((e) => reviewer || !e.internal)
            .map((e) => ({ action: e.action, note: e.note, internal: e.internal, createdAt: e.createdAt.toISOString(), by: names ? (names.get(e.actorId) ?? null) : e.actorId === a.applicantId ? "You" : "iSchoolie" })),
        editable: !reviewer && EDITABLE.includes(a.status),
        review: reviewer
            ? { role: reviewer, assignedToMe: reviewerId === s.ctx.actor.id, reviewer: reviewerId ? (names.get(reviewerId) ?? null) : null, duplicates: await duplicates(s, a) }
            : null,
    };
}
// ------------------------------------------------------------------ platform review
const QUEUES = {
    pending: ["SUBMITTED"],
    review: ["UNDER_REVIEW"],
    info: ["MORE_INFO"],
    approved: ["APPROVED"],
    rejected: ["REJECTED"],
};
const OPEN_REVIEW = ["SUBMITTED", "UNDER_REVIEW", "MORE_INFO"];
async function reviewQueue(s, queue) {
    await (0, access_1.needPlatform)(s);
    const ws = s.ctx.workspace.id;
    const ia = t.institutionApplication;
    const where = queue === "disputes" ? (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(ia.kind, "OWNERSHIP_CLAIM"), (0, drizzle_orm_1.inArray)(ia.status, OPEN_REVIEW)) : (0, drizzle_orm_1.inArray)(ia.status, [...QUEUES[queue]]);
    const rows = await s.tx.query.institutionApplication.findMany({
        where: (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(ia.workspaceId, ws), where),
        orderBy: [(0, drizzle_orm_1.asc)(ia.submittedAt)],
        limit: 100,
        with: { applicant: { columns: { displayName: true, handle: true } } },
    });
    const counts = await s.tx.select({ status: ia.status, n: (0, drizzle_orm_1.count)() }).from(ia).where((0, drizzle_orm_1.eq)(ia.workspaceId, ws)).groupBy(ia.status);
    const [{ n: disputes }] = (await s.tx.select({ n: (0, drizzle_orm_1.count)() }).from(ia).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(ia.workspaceId, ws), (0, drizzle_orm_1.eq)(ia.kind, "OWNERSHIP_CLAIM"), (0, drizzle_orm_1.inArray)(ia.status, OPEN_REVIEW))));
    const n = (st) => Number(counts.find((c) => c.status === st)?.n ?? 0);
    return {
        items: rows.map((a) => ({ id: a.id, kind: a.kind, status: a.status, name: a.name, type: a.type, city: a.city, state: a.state, applicant: a.applicant.displayName, submittedAt: a.submittedAt?.toISOString() ?? null })),
        counts: { pending: n("SUBMITTED"), review: n("UNDER_REVIEW"), info: n("MORE_INFO"), approved: n("APPROVED"), rejected: n("REJECTED"), disputes: Number(disputes) },
    };
}
async function reviewable(s, id) {
    await (0, access_1.needPlatform)(s);
    const [a] = await s.tx
        .select()
        .from(t.institutionApplication)
        .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.institutionApplication.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.eq)(t.institutionApplication.id, id), (0, drizzle_orm_1.ne)(t.institutionApplication.status, "DRAFT")))
        .limit(1);
    if (!a)
        throw (0, api_error_1.notFound)("That application");
    if (a.applicantId === s.ctx.actor.id)
        throw (0, api_error_1.forbidden)("You can’t review your own application.");
    return a;
}
/** Takes the application for review (or takes it over from another reviewer). */
async function assignReview(s, id) {
    const a = await reviewable(s, id);
    (0, access_1.changed)(await appFrom(s, id, ["SUBMITTED", "UNDER_REVIEW"], { status: "UNDER_REVIEW", reviewerId: s.ctx.actor.id }), "This application isn’t waiting for review.");
    await event(s.tx, s.ctx, { applicationId: id, action: "review started", internal: a.status === "UNDER_REVIEW" });
    await (0, access_1.record)(s.tx, s.ctx, {
        action: "application.assign",
        target: ["application", id],
        summary: `Took the review of ${a.name}`,
        notify: a.status === "SUBMITTED" ? [{ userId: a.applicantId, text: `iSchoolie started reviewing your application for ${a.name}.`, href: `/institutions/applications/${id}` }] : [],
    });
    return getApplication(s, id);
}
async function addReviewNote(s, id, note) {
    await reviewable(s, id);
    await event(s.tx, s.ctx, { applicationId: id, action: "note", note, internal: true });
    return getApplication(s, id);
}
/** Ask for more information, or reject. Only the assigned reviewer decides. */
async function sendBack(s, id, status, note) {
    const a = await reviewable(s, id);
    (0, access_1.changed)(await appFrom(s, id, "UNDER_REVIEW", { status, reviewMessage: note, ...(status === "REJECTED" ? { decidedAt: new Date() } : {}) }, (0, drizzle_orm_1.eq)(t.institutionApplication.reviewerId, s.ctx.actor.id)), "Start the review before deciding.");
    await event(s.tx, s.ctx, { applicationId: id, action: status === "REJECTED" ? "rejected" : "more information requested", note });
    await (0, access_1.record)(s.tx, s.ctx, {
        action: status === "REJECTED" ? "application.reject" : "application.request_info",
        target: ["application", id],
        summary: status === "REJECTED" ? `Rejected the application for ${a.name}` : `Asked for more information about ${a.name}`,
        notify: [
            {
                userId: a.applicantId,
                text: status === "REJECTED" ? `Your application for ${a.name} wasn’t approved. See why and what you can do.` : `iSchoolie needs more information about ${a.name}.`,
                href: `/institutions/applications/${id}`,
            },
        ],
    });
    return getApplication(s, id);
}
async function uniqueSlug(s, name, city) {
    const slugify = (x) => x.normalize("NFKD").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
    const base = slugify(name) || "institution";
    for (const slug of [base, `${base}-${slugify(city)}`, `${base}-${crypto.randomUUID().slice(0, 6)}`]) {
        if (RESERVED_SLUGS.has(slug))
            continue;
        const taken = await s.tx.select({ id: t.institution.id }).from(t.institution).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.institution.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.eq)(t.institution.slug, slug))).limit(1);
        if (!taken.length)
            return slug;
    }
    return `${base}-${crypto.randomUUID()}`;
}
async function approveApplication(s, id, input) {
    const before = await reviewable(s, id);
    const ws = s.ctx.workspace.id;
    (0, access_1.changed)(await appFrom(s, id, "UNDER_REVIEW", { status: "APPROVED", reviewMessage: "", decidedAt: new Date() }, (0, drizzle_orm_1.eq)(t.institutionApplication.reviewerId, s.ctx.actor.id)), "Start the review before deciding.");
    const [a] = await s.tx.select().from(t.institutionApplication).where((0, drizzle_orm_1.eq)(t.institutionApplication.id, id));
    let inst;
    if (a.kind === "OWNERSHIP_CLAIM") {
        const [found] = await s.tx.select().from(t.institution).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.institution.workspaceId, ws), (0, drizzle_orm_1.eq)(t.institution.id, a.institutionId), (0, drizzle_orm_1.ne)(t.institution.status, "REVOKED"))).limit(1);
        if (!found)
            throw (0, api_error_1.invalid)("That institution is no longer active.");
        inst = found;
        if (input.replaceOwners)
            await s.tx.delete(t.institutionRoleGrant).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.institutionRoleGrant.institutionId, inst.id), (0, drizzle_orm_1.eq)(t.institutionRoleGrant.role, "OWNER")));
    }
    else {
        const iid = (0, posts_1.rid)();
        inst = { id: iid, name: a.name };
        await s.tx.insert(t.institution).values({
            id: iid,
            workspaceId: ws,
            slug: await uniqueSlug(s, a.name, a.city),
            type: a.type,
            legalName: a.legalName,
            name: a.name,
            nameLower: a.name.toLowerCase(),
            description: a.description,
            website: a.website,
            city: a.city,
            state: a.state,
            country: a.country,
            logoMediaId: a.logoMediaId,
            updatedAt: new Date(),
        });
        await s.tx.update(t.institutionApplication).set({ institutionId: iid, updatedAt: new Date() }).where((0, drizzle_orm_1.eq)(t.institutionApplication.id, id));
    }
    const active = { status: "ACTIVE", title: a.repPosition, startedAt: new Date(), endedAt: null, expiresAt: null, reviewedById: s.ctx.actor.id, updatedAt: new Date() };
    const [m] = await s.tx
        .insert(t.institutionMembership)
        .values({ id: (0, posts_1.rid)(), workspaceId: ws, institutionId: inst.id, userId: a.applicantId, professionalName: a.repName, ...active })
        .onConflictDoUpdate({ target: [t.institutionMembership.institutionId, t.institutionMembership.userId], set: active })
        .returning({ id: t.institutionMembership.id });
    await s.tx.insert(t.institutionRoleGrant).values({ workspaceId: ws, institutionId: inst.id, membershipId: m.id, role: "OWNER", grantedById: s.ctx.actor.id }).onConflictDoNothing();
    await event(s.tx, s.ctx, { applicationId: id, institutionId: inst.id, action: "approved", note: input.note, internal: true });
    await (0, access_1.record)(s.tx, s.ctx, {
        institutionId: inst.id,
        action: a.kind === "NEW" ? "institution.verify" : "institution.transfer_ownership",
        target: ["institution", inst.id],
        summary: a.kind === "NEW" ? `iSchoolie verified ${inst.name}` : `iSchoolie approved an ownership claim for ${inst.name}`,
        notify: [{ userId: a.applicantId, text: `${before.name} is verified. Your institution workspace is ready.`, href: `/workspace/institution/${inst.id}` }],
    });
    return getApplication(s, id);
}
async function platformInstitutions(s, status) {
    await (0, access_1.needPlatform)(s);
    const rows = await s.tx.query.institution.findMany({
        where: (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.institution.workspaceId, s.ctx.workspace.id), status ? (0, drizzle_orm_1.eq)(t.institution.status, status) : undefined),
        orderBy: [(0, drizzle_orm_1.asc)(t.institution.nameLower)],
        limit: 200,
        with: { verificationEvents: { orderBy: [(0, drizzle_orm_1.desc)(t.verificationEvent.createdAt)], limit: 1 } },
    });
    return rows.map((i) => ({ id: i.id, slug: i.slug, name: i.name, type: i.type, city: i.city, status: i.status, verifiedAt: i.verifiedAt.toISOString(), lastNote: i.verificationEvents[0]?.note ?? "" }));
}
/** Suspend, reinstate or revoke. Badges, search and access follow at once: they read this status. */
async function setInstitutionStatus(s, id, action, note) {
    await (0, access_1.needPlatform)(s, action === "revoke");
    const [inst] = await s.tx.select().from(t.institution).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.institution.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.eq)(t.institution.id, id))).limit(1);
    if (!inst)
        throw (0, api_error_1.notFound)("That institution");
    const [own] = await s.tx
        .select({ id: t.institutionMembership.id })
        .from(t.institutionMembership)
        .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.institutionMembership.institutionId, id), (0, drizzle_orm_1.eq)(t.institutionMembership.userId, s.ctx.actor.id), (0, drizzle_orm_1.eq)(t.institutionMembership.status, "ACTIVE")))
        .limit(1);
    if (own)
        throw (0, api_error_1.forbidden)("You can’t decide on an institution you belong to.");
    const [from, to, done] = {
        suspend: [["VERIFIED"], "SUSPENDED", "suspended"],
        reinstate: [["SUSPENDED"], "VERIFIED", "reinstated"],
        revoke: [["VERIFIED", "SUSPENDED"], "REVOKED", "revoked"],
    }[action];
    // Who to tell, read before the change.
    const staff = await s.tx.select({ userId: t.institutionMembership.userId }).from(t.institutionMembership).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.institutionMembership.institutionId, id), (0, drizzle_orm_1.eq)(t.institutionMembership.status, "ACTIVE")));
    (0, access_1.changed)(await s.tx.update(t.institution).set({ status: to, updatedAt: new Date() }).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.institution.id, id), (0, drizzle_orm_1.inArray)(t.institution.status, from))), "That isn’t possible from the institution’s current status.");
    await event(s.tx, s.ctx, { institutionId: id, action: done, note });
    await (0, access_1.record)(s.tx, s.ctx, {
        institutionId: id,
        action: `institution.${action}`,
        target: ["institution", id],
        summary: `iSchoolie ${done} ${inst.name}: ${note}`,
        notify: staff.map((m) => ({ userId: m.userId, text: `iSchoolie ${done} the verification of ${inst.name}.`, href: to === "REVOKED" ? "/workspace" : `/workspace/institution/${id}` })),
    });
    return { status: to };
}
//# sourceMappingURL=applications.js.map