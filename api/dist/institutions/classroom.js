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
exports.classLabel = void 0;
exports.myStudentRecord = myStudentRecord;
exports.myGuardianLink = myGuardianLink;
exports.canReadClass = canReadClass;
exports.classSummary = classSummary;
exports.announcementsFor = announcementsFor;
exports.resourcesFor = resourcesFor;
/** What a class looks like to the people in it: shared by the staff, student and guardian workspaces. Ported from web/src/server/institutions/classroom.ts. */
const drizzle_orm_1 = require("drizzle-orm");
const t = __importStar(require("../db/schema"));
const api_error_1 = require("../common/api-error");
const institutions_1 = require("@ischoolie/shared/institutions");
const access_1 = require("./access");
/** The current enrollment of a student (the old `enrollments: { where: { endedAt: null }, take: 1 }`). */
async function currentEnrollments(s, studentId) {
    return s.tx.select().from(t.studentEnrollment).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.studentEnrollment.studentId, studentId), (0, drizzle_orm_1.isNull)(t.studentEnrollment.endedAt))).limit(1);
}
/** The signed-in student's own record in one institution (approved, current, institution verified). */
async function myStudentRecord(s, institutionId) {
    const r = await s.tx.query.studentRecord.findFirst({
        where: (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.studentRecord.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.eq)(t.studentRecord.institutionId, institutionId), (0, drizzle_orm_1.eq)(t.studentRecord.userId, s.ctx.actor.id), (0, drizzle_orm_1.eq)(t.studentRecord.status, "ACTIVE")),
        with: { institution: true },
    });
    if (!r || r.institution.status === "REVOKED")
        throw (0, api_error_1.notFound)("That student workspace");
    if (r.institution.status !== "VERIFIED")
        throw (0, api_error_1.forbidden)("This institution is suspended, so its student workspace is paused.");
    return { ...r, enrollments: await currentEnrollments(s, r.id) };
}
/**
 * The signed-in guardian's link to one child, re-checked on every request: the link is active,
 * the student is current, the institution is verified and — once the student is an adult — the
 * student has agreed.
 */
async function myGuardianLink(s, linkId) {
    const l = await s.tx.query.guardianLink.findFirst({
        where: (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.guardianLink.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.eq)(t.guardianLink.id, linkId), (0, drizzle_orm_1.eq)(t.guardianLink.guardianId, s.ctx.actor.id), (0, drizzle_orm_1.eq)(t.guardianLink.status, "ACTIVE"), (0, drizzle_orm_1.sql) `EXISTS (SELECT 1 FROM ${t.studentRecord} sr WHERE sr.id = ${t.guardianLink.studentId} AND sr.status = 'ACTIVE')`),
        with: { institution: true, student: true },
    });
    if (!l || l.institution.status === "REVOKED")
        throw (0, api_error_1.notFound)("That guardian workspace");
    if (l.institution.status !== "VERIFIED")
        throw (0, api_error_1.forbidden)("This institution is suspended, so guardian access is paused.");
    if (!(0, institutions_1.studentAllowsGuardian)(l.student.birthDate, l.studentConsentAt))
        throw (0, api_error_1.forbidden)("This student is an adult. They need to agree before you can see their information.");
    return { ...l, student: { ...l.student, enrollments: await currentEnrollments(s, l.student.id) } };
}
/** Staff, student or guardian access to one class's shared material. */
async function canReadClass(s, institutionId, classId, scope) {
    const staff = await (0, access_1.staffAccess)(s, institutionId).catch(() => null);
    if (staff && (0, access_1.classAbilities)(staff, classId).read)
        return true;
    const student = await myStudentRecord(s, institutionId).catch(() => null);
    if (student?.enrollments[0]?.classId === classId)
        return true;
    const links = await s.tx
        .select({ id: t.guardianLink.id })
        .from(t.guardianLink)
        .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.guardianLink.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.eq)(t.guardianLink.institutionId, institutionId), (0, drizzle_orm_1.eq)(t.guardianLink.guardianId, s.ctx.actor.id), (0, drizzle_orm_1.eq)(t.guardianLink.status, "ACTIVE"), (0, drizzle_orm_1.sql) `${scope} = ANY(${t.guardianLink.scopes})`));
    for (const { id } of links) {
        const link = await myGuardianLink(s, id).catch(() => null);
        if (link?.student.enrollments[0]?.classId === classId)
            return true;
    }
    return false;
}
const classLabel = (c) => `${c.grade} – ${c.section}`;
exports.classLabel = classLabel;
async function classSummary(s, institutionId, classId) {
    const c = await s.tx.query.classSection.findFirst({
        where: (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.classSection.institutionId, institutionId), (0, drizzle_orm_1.eq)(t.classSection.id, classId)),
        with: { year: true, program: { columns: { name: true } } },
    });
    if (!c)
        throw (0, api_error_1.notFound)("That class");
    const assignments = await s.tx.query.teacherAssignment.findMany({
        where: (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.teacherAssignment.classId, classId), (0, drizzle_orm_1.isNull)(t.teacherAssignment.endedAt), (0, drizzle_orm_1.sql) `EXISTS (SELECT 1 FROM ${t.institutionMembership} im WHERE im.id = ${t.teacherAssignment.membershipId} AND im.status = 'ACTIVE' AND (im."expiresAt" IS NULL OR im."expiresAt" > ${new Date()}))`),
        with: { subject: { columns: { name: true } }, membership: { columns: { id: true, professionalName: true }, with: { user: { columns: { displayName: true } } } } },
        orderBy: [(0, drizzle_orm_1.asc)(t.teacherAssignment.startsAt)],
    });
    const teachers = assignments.map((a) => ({
        id: a.id,
        membershipId: a.membershipId,
        kind: a.kind,
        name: a.membership.professionalName || a.membership.user.displayName,
        subject: a.subject?.name ?? null,
    }));
    return { id: c.id, label: (0, exports.classLabel)(c), grade: c.grade, section: c.section, status: c.status, year: c.year.name, program: c.program?.name ?? null, teachers };
}
async function announcementsFor(s, institutionId, opts) {
    const rows = await s.tx.query.institutionAnnouncement.findMany({
        where: (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.institutionAnnouncement.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.eq)(t.institutionAnnouncement.institutionId, institutionId), (0, drizzle_orm_1.or)(opts.audiences.length ? (0, drizzle_orm_1.inArray)(t.institutionAnnouncement.audience, opts.audiences) : (0, drizzle_orm_1.sql) `false`, (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.institutionAnnouncement.audience, "CLASS"), opts.classIds.length ? (0, drizzle_orm_1.inArray)(t.institutionAnnouncement.classId, opts.classIds) : (0, drizzle_orm_1.sql) `false`))),
        with: { class: { columns: { grade: true, section: true } } },
        orderBy: [(0, drizzle_orm_1.desc)(t.institutionAnnouncement.createdAt)],
        limit: opts.take ?? 50,
    });
    const names = await (0, access_1.namesOf)(s, rows.map((r) => r.authorId));
    return rows.map((r) => ({
        id: r.id,
        audience: r.audience,
        classId: r.classId,
        className: r.class ? (0, exports.classLabel)(r.class) : null,
        title: r.title,
        body: r.body,
        author: names.get(r.authorId) ?? "Staff",
        createdAt: r.createdAt.toISOString(),
    }));
}
async function resourcesFor(s, institutionId, classId) {
    const rows = await s.tx.query.classResource.findMany({
        where: (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.classResource.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.eq)(t.classResource.institutionId, institutionId), (0, drizzle_orm_1.eq)(t.classResource.classId, classId)),
        with: { subject: { columns: { name: true } }, file: { columns: { id: true, name: true, bytes: true } } },
        orderBy: [(0, drizzle_orm_1.desc)(t.classResource.createdAt)],
        limit: 100,
    });
    return rows.map((r) => ({ id: r.id, title: r.title, description: r.description, url: r.url || null, subject: r.subject?.name ?? null, file: r.file ?? null, createdAt: r.createdAt.toISOString() }));
}
//# sourceMappingURL=classroom.js.map