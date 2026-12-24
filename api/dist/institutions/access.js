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
exports.day = exports.hashCode = exports.can = exports.activeMembership = void 0;
exports.staffAccess = staffAccess;
exports.need = need;
exports.classAbilities = classAbilities;
exports.platformRole = platformRole;
exports.needPlatform = needPlatform;
exports.record = record;
exports.staffWith = staffWith;
exports.classTeachers = classTeachers;
exports.platformStaff = platformStaff;
exports.changed = changed;
exports.namesOf = namesOf;
exports.newCode = newCode;
/**
 * Who may do what inside an institution. Ported from web/src/server/institutions/access.ts: every
 * private institution operation starts here and is checked against current rows on every request.
 * Denied by default. Row-level security (0001) enforces the same rules underneath.
 *
 * A staff member's access = active, unexpired membership in this institution
 *   + institution-wide permissions from their role grants (ROLE_TEMPLATES)
 *   + class-scoped abilities from their current teaching assignments.
 */
const drizzle_orm_1 = require("drizzle-orm");
const t = __importStar(require("../db/schema"));
const api_error_1 = require("../common/api-error");
const tokens_1 = require("../auth/tokens");
const institutions_1 = require("@ischoolie/shared/institutions");
const realtime_1 = require("../social/realtime");
const queue_1 = require("../push/queue");
const posts_1 = require("../social/posts");
/** An active, unexpired membership (the old activeMembership()). */
const activeMembership = (now = new Date()) => (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.institutionMembership.status, "ACTIVE"), (0, drizzle_orm_1.or)((0, drizzle_orm_1.isNull)(t.institutionMembership.expiresAt), (0, drizzle_orm_1.gt)(t.institutionMembership.expiresAt, now)));
exports.activeMembership = activeMembership;
/**
 * Staff access, or an error that doesn't reveal whether the institution exists. `write` also
 * requires the institution to be verified right now: a suspended one is read-only and a revoked
 * one is closed.
 */
async function staffAccess(s, institutionId, opts = {}) {
    const [m] = await s.tx
        .select({ id: t.institutionMembership.id, inst: { id: t.institution.id, slug: t.institution.slug, name: t.institution.name, status: t.institution.status } })
        .from(t.institutionMembership)
        .innerJoin(t.institution, (0, drizzle_orm_1.eq)(t.institution.id, t.institutionMembership.institutionId))
        .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.institutionMembership.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.eq)(t.institutionMembership.institutionId, institutionId), (0, drizzle_orm_1.eq)(t.institutionMembership.userId, s.ctx.actor.id), (0, exports.activeMembership)(), (0, drizzle_orm_1.ne)(t.institution.status, "REVOKED")))
        .limit(1);
    if (!m)
        throw (0, api_error_1.notFound)("That institution workspace");
    if (opts.write && m.inst.status !== "VERIFIED")
        throw (0, api_error_1.forbidden)("This institution is suspended. Its workspace is read-only until iSchoolie reinstates it.");
    const roles = (await s.tx.select({ role: t.institutionRoleGrant.role }).from(t.institutionRoleGrant).where((0, drizzle_orm_1.eq)(t.institutionRoleGrant.membershipId, m.id))).map((r) => r.role);
    const assignments = await s.tx
        .select({ classId: t.teacherAssignment.classId, kind: t.teacherAssignment.kind })
        .from(t.teacherAssignment)
        .innerJoin(t.classSection, (0, drizzle_orm_1.eq)(t.classSection.id, t.teacherAssignment.classId))
        .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.teacherAssignment.membershipId, m.id), (0, drizzle_orm_1.isNull)(t.teacherAssignment.endedAt), (0, drizzle_orm_1.ne)(t.classSection.status, "ARCHIVED")));
    const classes = new Map();
    for (const a of assignments)
        classes.set(a.classId, (classes.get(a.classId) ?? new Set()).add(a.kind));
    return { institution: m.inst, membershipId: m.id, roles, permissions: (0, institutions_1.permissionsOf)(roles), classes };
}
const can = (a, perm) => a.permissions.has(perm);
exports.can = can;
function need(a, perm) {
    if (!(0, exports.can)(a, perm))
        throw (0, api_error_1.forbidden)("Your role in this institution doesn’t allow that.");
}
/** What this person may do with one class. */
function classAbilities(a, classId) {
    const teaches = a.classes.get(classId);
    const classTeacher = !!teaches?.has("CLASS_TEACHER");
    return {
        read: !!teaches || (0, exports.can)(a, "institution.classes.read"),
        /** Names and roll numbers. */
        roster: !!teaches || (0, exports.can)(a, "institution.students.read"),
        /** Admission numbers, birth dates and account links. */
        records: classTeacher || (0, exports.can)(a, "institution.students.read"),
        reviewEnrollment: classTeacher || (0, exports.can)(a, "institution.students.verify_enrollment"),
        publish: !!teaches || (0, exports.can)(a, "institution.announcements.publish"),
        update: (0, exports.can)(a, "institution.classes.update"),
    };
}
async function platformRole(s) {
    const [g] = await s.tx
        .select({ role: t.platformGrant.role })
        .from(t.platformGrant)
        .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.platformGrant.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.eq)(t.platformGrant.userId, s.ctx.actor.id)))
        .limit(1);
    return g?.role ?? null;
}
async function needPlatform(s, admin = false) {
    const role = await platformRole(s);
    // The verification center doesn't exist for anyone else.
    if (!role)
        throw (0, api_error_1.notFound)();
    if (admin && role !== "ADMIN")
        throw (0, api_error_1.forbidden)("Only iSchoolie platform admins can do that.");
    return role;
}
/**
 * Records who did what and tells the people concerned, in the request's transaction. Notices are
 * keyed by the audit event, so a retried request (which fails its state check) can't repeat them.
 */
async function record(db, ctx, e) {
    const ws = ctx.workspace.id;
    // The id is made here: the person acting may not be allowed to read the event back.
    const eventId = (0, posts_1.rid)();
    await db.insert(t.auditEvent).values({
        id: eventId,
        workspaceId: ws,
        institutionId: e.institutionId ?? null,
        actorId: ctx.actor.id,
        action: e.action,
        targetType: e.target[0],
        targetId: e.target[1],
        summary: e.summary,
    });
    const notices = [...new Map((e.notify ?? []).map((n) => [n.userId, n])).values()];
    if (!notices.length)
        return;
    await db
        .insert(t.notification)
        .values(notices.map((n) => ({ id: (0, posts_1.rid)(), workspaceId: ws, recipientId: n.userId, actorId: ctx.actor.id, type: "INSTITUTION", text: n.text, href: n.href, dedupeKey: `inst:${eventId}:${n.userId}` })))
        .onConflictDoNothing();
    await (0, realtime_1.publish)({ type: "notification", ws, users: notices.map((n) => n.userId) });
    for (const n of notices)
        if (n.userId !== ctx.actor.id)
            await (0, queue_1.queuePush)(db, { workspaceId: ws, userId: n.userId, category: "school", dedupe: `inst:${eventId}` });
}
/** Active staff whose roles include a permission (to notify reviewers). A database function: no staff list is read. */
async function staffWith(db, institutionId, perm) {
    const rows = (await db.execute((0, drizzle_orm_1.sql) `SELECT rls.staff_with_permission(${institutionId}, ${perm}) AS id`)).rows;
    return rows.map((r) => r.id);
}
/** The current teachers of a class (to notify them). */
async function classTeachers(db, classId) {
    const rows = (await db.execute((0, drizzle_orm_1.sql) `SELECT rls.class_teachers(${classId}) AS id`)).rows;
    return rows.map((r) => r.id);
}
async function platformStaff(db) {
    const rows = (await db.execute((0, drizzle_orm_1.sql) `SELECT rls.platform_staff() AS id`)).rows;
    return rows.map((r) => r.id);
}
// ------------------------------------------------------------------ helpers
/** Throws when a guarded status change matched nothing: someone else acted first. */
function changed(r, message = "This was already updated. Refresh to see the latest.") {
    if (r.rowCount !== 1)
        throw new api_error_1.ApiError("CONFLICT", message);
}
/** Display names for the plain user ids kept on history rows. */
async function namesOf(s, ids) {
    const list = [...new Set(ids.filter((x) => !!x))];
    if (!list.length)
        return new Map();
    const rows = await s.tx.select({ id: t.user.id, displayName: t.user.displayName }).from(t.user).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.user.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.inArray)(t.user.id, list)));
    return new Map(rows.map((r) => [r.id, r.displayName]));
}
/** A one-time code to hand over in person or on paper (30 days); only its hash is stored. */
function newCode() {
    const code = (0, tokens_1.newHumanCode)();
    return { code, hash: (0, exports.hashCode)(code), expiresAt: new Date(Date.now() + 30 * 86400_000) };
}
const hashCode = (code) => (0, tokens_1.hashHumanCode)(code);
exports.hashCode = hashCode;
const day = (d) => d?.toISOString().slice(0, 10) ?? null;
exports.day = day;
//# sourceMappingURL=access.js.map