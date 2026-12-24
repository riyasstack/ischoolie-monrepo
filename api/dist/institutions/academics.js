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
exports.structure = structure;
exports.saveStructure = saveStructure;
exports.deleteStructure = deleteStructure;
exports.listClasses = listClasses;
exports.getClass = getClass;
exports.createClass = createClass;
exports.updateClass = updateClass;
exports.assignTeacher = assignTeacher;
exports.endAssignment = endAssignment;
exports.listAnnouncements = listAnnouncements;
exports.createAnnouncement = createAnnouncement;
exports.deleteAnnouncement = deleteAnnouncement;
exports.addResource = addResource;
exports.deleteResource = deleteResource;
exports.overview = overview;
const drizzle_orm_1 = require("drizzle-orm");
const t = __importStar(require("../db/schema"));
const api_error_1 = require("../common/api-error");
const posts_1 = require("../social/posts");
const institutions_1 = require("@ischoolie/shared/institutions");
const access_1 = require("./access");
const classroom_1 = require("./classroom");
const files_1 = require("./files");
/** Postgres foreign-key violation (possibly wrapped by Drizzle). */
function isFkViolation(e) {
    for (let x = e, i = 0; x && i < 5; x = x.cause, i++)
        if (x.code === "23503")
            return true;
    return false;
}
const n = async (q) => Number((await q)[0]?.n ?? 0);
// ------------------------------------------------------------------ structure
async function structure(s, institutionId) {
    await (0, access_1.staffAccess)(s, institutionId);
    const ws = s.ctx.workspace.id;
    const years = await s.tx.select().from(t.academicYear).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.academicYear.workspaceId, ws), (0, drizzle_orm_1.eq)(t.academicYear.institutionId, institutionId))).orderBy((0, drizzle_orm_1.desc)(t.academicYear.startsOn));
    const terms = await s.tx.select().from(t.academicTerm).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.academicTerm.workspaceId, ws), (0, drizzle_orm_1.eq)(t.academicTerm.institutionId, institutionId))).orderBy((0, drizzle_orm_1.asc)(t.academicTerm.startsOn));
    const departments = await s.tx.select().from(t.department).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.department.workspaceId, ws), (0, drizzle_orm_1.eq)(t.department.institutionId, institutionId))).orderBy((0, drizzle_orm_1.asc)(t.department.name));
    const programs = await s.tx.select().from(t.academicProgram).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.academicProgram.workspaceId, ws), (0, drizzle_orm_1.eq)(t.academicProgram.institutionId, institutionId))).orderBy((0, drizzle_orm_1.asc)(t.academicProgram.name));
    const subjects = await s.tx.select().from(t.subject).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.subject.workspaceId, ws), (0, drizzle_orm_1.eq)(t.subject.institutionId, institutionId))).orderBy((0, drizzle_orm_1.asc)(t.subject.name));
    return {
        years: years.map((y) => ({ id: y.id, name: y.name, startsOn: (0, access_1.day)(y.startsOn), endsOn: (0, access_1.day)(y.endsOn), isCurrent: y.isCurrent })),
        terms: terms.map((x) => ({ id: x.id, name: x.name, yearId: x.yearId, startsOn: (0, access_1.day)(x.startsOn), endsOn: (0, access_1.day)(x.endsOn) })),
        departments: departments.map((d) => ({ id: d.id, name: d.name })),
        programs: programs.map((p) => ({ id: p.id, name: p.name, departmentId: p.departmentId })),
        subjects: subjects.map((x) => ({ id: x.id, name: x.name, code: x.code, departmentId: x.departmentId })),
    };
}
const TABLES = { years: t.academicYear, terms: t.academicTerm, departments: t.department, programs: t.academicProgram, subjects: t.subject };
/** Creates (id null) or updates one item. Related ids are tied to this institution by the database. */
async function saveStructure(s, institutionId, kind, id, body) {
    const a = await (0, access_1.staffAccess)(s, institutionId, { write: true });
    (0, access_1.need)(a, "institution.structure.manage");
    const ws = s.ctx.workspace.id;
    const scope = { workspaceId: ws, institutionId };
    const dates = (d) => {
        if (d.endsOn <= d.startsOn)
            throw (0, api_error_1.invalid)("The end date must be after the start date.");
        return { startsOn: new Date(d.startsOn), endsOn: new Date(d.endsOn) };
    };
    const table = TABLES[kind];
    const mine = (extra) => (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(table.workspaceId, ws), (0, drizzle_orm_1.eq)(table.institutionId, institutionId), extra);
    const one = (r) => {
        if (r.rowCount !== 1)
            throw (0, api_error_1.notFound)("That item");
    };
    const input = institutions_1.structureSchemas[kind].parse(body);
    const save = async (data) => {
        if (id)
            one(await s.tx.update(table).set(data).where(mine((0, drizzle_orm_1.eq)(table.id, id))));
        else
            await s.tx.insert(table).values({ id: (0, posts_1.rid)(), ...scope, ...data });
    };
    try {
        await s.tx.transaction(async () => {
            if (kind === "years") {
                const d = institutions_1.structureSchemas.years.parse(body);
                if (d.isCurrent)
                    await s.tx.update(t.academicYear).set({ isCurrent: false }).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.academicYear.workspaceId, ws), (0, drizzle_orm_1.eq)(t.academicYear.institutionId, institutionId), (0, drizzle_orm_1.eq)(t.academicYear.isCurrent, true)));
                await save({ name: d.name, isCurrent: d.isCurrent, ...dates(d) });
            }
            else if (kind === "terms") {
                const d = institutions_1.structureSchemas.terms.parse(body);
                const [year] = await s.tx.select().from(t.academicYear).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.academicYear.workspaceId, ws), (0, drizzle_orm_1.eq)(t.academicYear.institutionId, institutionId), (0, drizzle_orm_1.eq)(t.academicYear.id, d.yearId))).limit(1);
                if (!year)
                    throw (0, api_error_1.notFound)("That academic year");
                const data = { name: d.name, yearId: d.yearId, ...dates(d) };
                if (data.startsOn < year.startsOn || data.endsOn > year.endsOn)
                    throw (0, api_error_1.invalid)("A term must fall inside its academic year.");
                await save(data);
            }
            else if (kind === "departments") {
                await save(institutions_1.structureSchemas.departments.parse(body));
            }
            else if (kind === "programs") {
                await save(institutions_1.structureSchemas.programs.parse(body));
            }
            else {
                await save(institutions_1.structureSchemas.subjects.parse(body));
            }
            await (0, access_1.record)(s.tx, s.ctx, { institutionId, action: `structure.${id ? "update" : "create"}`, target: [kind, id ?? input.name], summary: `${id ? "Updated" : "Added"} ${input.name} (${kind})` });
        });
    }
    catch (e) {
        if (isFkViolation(e))
            throw (0, api_error_1.notFound)("That department");
        throw e;
    }
    return structure(s, institutionId);
}
async function deleteStructure(s, institutionId, kind, id) {
    const a = await (0, access_1.staffAccess)(s, institutionId, { write: true });
    (0, access_1.need)(a, "institution.structure.manage");
    const table = TABLES[kind];
    try {
        await s.tx.transaction(async () => {
            const r = await s.tx.delete(table).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(table.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.eq)(table.institutionId, institutionId), (0, drizzle_orm_1.eq)(table.id, id)));
            if (!r.rowCount)
                throw (0, api_error_1.notFound)("That item");
            await (0, access_1.record)(s.tx, s.ctx, { institutionId, action: "structure.delete", target: [kind, id], summary: `Removed an item from ${kind}` });
        });
    }
    catch (e) {
        if (isFkViolation(e))
            throw new api_error_1.ApiError("CONFLICT", "This is in use by a class, subject or program, so it can’t be removed.");
        throw e;
    }
    return structure(s, institutionId);
}
// ------------------------------------------------------------------ classes
const activeTeacherOf = (0, drizzle_orm_1.sql) `EXISTS (SELECT 1 FROM ${t.institutionMembership} im WHERE im.id = ${t.teacherAssignment.membershipId} AND im.status = 'ACTIVE' AND (im."expiresAt" IS NULL OR im."expiresAt" > ${new Date()}))`;
async function listClasses(s, institutionId, yearId) {
    const a = await (0, access_1.staffAccess)(s, institutionId);
    const rows = await s.tx
        .select({ c: t.classSection, year: t.academicYear.name })
        .from(t.classSection)
        .innerJoin(t.academicYear, (0, drizzle_orm_1.eq)(t.academicYear.id, t.classSection.yearId))
        .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.classSection.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.eq)(t.classSection.institutionId, institutionId), yearId ? (0, drizzle_orm_1.eq)(t.classSection.yearId, yearId) : undefined, (0, access_1.can)(a, "institution.classes.read") ? undefined : a.classes.size ? (0, drizzle_orm_1.inArray)(t.classSection.id, [...a.classes.keys()]) : (0, drizzle_orm_1.sql) `false`))
        .orderBy((0, drizzle_orm_1.desc)(t.academicYear.startsOn), (0, drizzle_orm_1.asc)(t.classSection.grade), (0, drizzle_orm_1.asc)(t.classSection.section))
        .limit(500);
    const ids = rows.map((r) => r.c.id);
    const teachers = ids.length
        ? await s.tx.query.teacherAssignment.findMany({
            where: (0, drizzle_orm_1.and)((0, drizzle_orm_1.inArray)(t.teacherAssignment.classId, ids), (0, drizzle_orm_1.eq)(t.teacherAssignment.kind, "CLASS_TEACHER"), (0, drizzle_orm_1.isNull)(t.teacherAssignment.endedAt), activeTeacherOf),
            columns: { classId: true },
            with: { membership: { columns: { professionalName: true }, with: { user: { columns: { displayName: true } } } } },
        })
        : [];
    const counts = new Map((ids.length
        ? await s.tx
            .select({ k: t.studentEnrollment.classId, n: (0, drizzle_orm_1.count)() })
            .from(t.studentEnrollment)
            .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.inArray)(t.studentEnrollment.classId, ids), (0, drizzle_orm_1.isNull)(t.studentEnrollment.endedAt)))
            .groupBy(t.studentEnrollment.classId)
        : []).map((r) => [r.k, Number(r.n)]));
    return rows.map(({ c, year }) => {
        const tm = teachers.find((x) => x.classId === c.id)?.membership;
        return { id: c.id, label: (0, classroom_1.classLabel)(c), yearId: c.yearId, year, status: c.status, classTeacher: tm ? tm.professionalName || tm.user.displayName : null, students: counts.get(c.id) ?? 0 };
    });
}
const findClass = (s, institutionId, id) => s.tx
    .select()
    .from(t.classSection)
    .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.classSection.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.eq)(t.classSection.institutionId, institutionId), (0, drizzle_orm_1.eq)(t.classSection.id, id)))
    .limit(1)
    .then((r) => r[0]);
async function getClass(s, institutionId, classId) {
    const a = await (0, access_1.staffAccess)(s, institutionId);
    const abilities = (0, access_1.classAbilities)(a, classId);
    if (!abilities.read || !(await findClass(s, institutionId, classId)))
        throw (0, api_error_1.notFound)("That class");
    const summary = await (0, classroom_1.classSummary)(s, institutionId, classId);
    const announcements = await (0, classroom_1.announcementsFor)(s, institutionId, { classIds: [classId], audiences: [] });
    const resources = await (0, classroom_1.resourcesFor)(s, institutionId, classId);
    return { ...summary, announcements, resources, can: { ...abilities, assign: (0, access_1.can)(a, "institution.classes.assign_teacher") } };
}
async function createClass(s, institutionId, d) {
    const a = await (0, access_1.staffAccess)(s, institutionId, { write: true });
    (0, access_1.need)(a, "institution.classes.create");
    const ws = s.ctx.workspace.id;
    const [year] = await s.tx.select().from(t.academicYear).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.academicYear.workspaceId, ws), (0, drizzle_orm_1.eq)(t.academicYear.institutionId, institutionId), (0, drizzle_orm_1.eq)(t.academicYear.id, d.yearId))).limit(1);
    if (!year)
        throw (0, api_error_1.notFound)("That academic year");
    if (d.programId && !(await s.tx.select({ id: t.academicProgram.id }).from(t.academicProgram).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.academicProgram.institutionId, institutionId), (0, drizzle_orm_1.eq)(t.academicProgram.id, d.programId))).limit(1)).length)
        throw (0, api_error_1.notFound)("That program");
    const id = (0, posts_1.rid)();
    const [c] = await s.tx.insert(t.classSection).values({ id, workspaceId: ws, institutionId, ...d }).returning();
    await (0, access_1.record)(s.tx, s.ctx, { institutionId, action: "class.create", target: ["class", id], summary: `Created ${(0, classroom_1.classLabel)(c)} for ${year.name}` });
    return { id };
}
async function updateClass(s, institutionId, classId, d) {
    const a = await (0, access_1.staffAccess)(s, institutionId, { write: true });
    (0, access_1.need)(a, "institution.classes.update");
    if (!(await findClass(s, institutionId, classId)))
        throw (0, api_error_1.notFound)("That class");
    const [c] = Object.keys(d).length
        ? await s.tx.update(t.classSection).set(d).where((0, drizzle_orm_1.eq)(t.classSection.id, classId)).returning()
        : [await findClass(s, institutionId, classId)];
    await (0, access_1.record)(s.tx, s.ctx, { institutionId, action: "class.update", target: ["class", classId], summary: `Updated ${(0, classroom_1.classLabel)(c)}${d.status ? ` (${d.status.toLowerCase()})` : ""}` });
    return getClass(s, institutionId, classId);
}
/** Assigning a new class teacher ends the previous one's responsibility; history is kept. */
async function assignTeacher(s, institutionId, classId, d) {
    const a = await (0, access_1.staffAccess)(s, institutionId, { write: true });
    (0, access_1.need)(a, "institution.classes.assign_teacher");
    const ws = s.ctx.workspace.id;
    const c = await findClass(s, institutionId, classId);
    const m = await s.tx.query.institutionMembership.findFirst({
        where: (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.institutionMembership.workspaceId, ws), (0, drizzle_orm_1.eq)(t.institutionMembership.institutionId, institutionId), (0, drizzle_orm_1.eq)(t.institutionMembership.id, d.membershipId), (0, access_1.activeMembership)()),
        with: { user: { columns: { displayName: true } } },
    });
    if (!c)
        throw (0, api_error_1.notFound)("That class");
    if (c.status === "ARCHIVED")
        throw (0, api_error_1.invalid)("This class is archived.");
    if (!m)
        throw (0, api_error_1.invalid)("Choose a current member of this institution.");
    if (d.subjectId && !(await s.tx.select({ id: t.subject.id }).from(t.subject).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.subject.institutionId, institutionId), (0, drizzle_orm_1.eq)(t.subject.id, d.subjectId))).limit(1)).length)
        throw (0, api_error_1.notFound)("That subject");
    if (d.kind === "CLASS_TEACHER")
        await s.tx.update(t.teacherAssignment).set({ endedAt: new Date() }).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.teacherAssignment.classId, classId), (0, drizzle_orm_1.eq)(t.teacherAssignment.kind, "CLASS_TEACHER"), (0, drizzle_orm_1.isNull)(t.teacherAssignment.endedAt)));
    await s.tx.insert(t.teacherAssignment).values({ id: (0, posts_1.rid)(), workspaceId: ws, institutionId, classId, assignedById: s.ctx.actor.id, ...d });
    await (0, access_1.record)(s.tx, s.ctx, {
        institutionId,
        action: "class.assign_teacher",
        target: ["class", classId],
        summary: `Assigned ${m.user.displayName} to ${(0, classroom_1.classLabel)(c)} as ${d.kind === "CLASS_TEACHER" ? "class" : "subject"} teacher`,
        notify: [{ userId: m.userId, text: `You were assigned to ${(0, classroom_1.classLabel)(c)} at ${a.institution.name}.`, href: `/workspace/institution/${institutionId}/classes/${classId}` }],
    });
    return getClass(s, institutionId, classId);
}
async function endAssignment(s, institutionId, classId, assignmentId) {
    const a = await (0, access_1.staffAccess)(s, institutionId, { write: true });
    (0, access_1.need)(a, "institution.classes.assign_teacher");
    const r = await s.tx
        .update(t.teacherAssignment)
        .set({ endedAt: new Date() })
        .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.teacherAssignment.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.eq)(t.teacherAssignment.institutionId, institutionId), (0, drizzle_orm_1.eq)(t.teacherAssignment.classId, classId), (0, drizzle_orm_1.eq)(t.teacherAssignment.id, assignmentId), (0, drizzle_orm_1.isNull)(t.teacherAssignment.endedAt)));
    if (!r.rowCount)
        throw (0, api_error_1.notFound)("That assignment");
    const ta = (await s.tx.query.teacherAssignment.findFirst({ where: (0, drizzle_orm_1.eq)(t.teacherAssignment.id, assignmentId), with: { membership: { columns: { userId: true } }, class: true } }));
    await (0, access_1.record)(s.tx, s.ctx, {
        institutionId,
        action: "class.end_assignment",
        target: ["class", classId],
        summary: `Ended a teaching assignment in ${(0, classroom_1.classLabel)(ta.class)}`,
        notify: [{ userId: ta.membership.userId, text: `Your assignment to ${(0, classroom_1.classLabel)(ta.class)} at ${a.institution.name} ended.`, href: `/workspace/institution/${institutionId}` }],
    });
    return getClass(s, institutionId, classId);
}
// ------------------------------------------------------------------ announcements
async function listAnnouncements(s, institutionId) {
    const a = await (0, access_1.staffAccess)(s, institutionId);
    const classIds = (0, access_1.can)(a, "institution.classes.read")
        ? (await s.tx.select({ id: t.classSection.id }).from(t.classSection).where((0, drizzle_orm_1.eq)(t.classSection.institutionId, institutionId))).map((c) => c.id)
        : [...a.classes.keys()];
    return (0, classroom_1.announcementsFor)(s, institutionId, { classIds, audiences: ["PUBLIC", "STAFF", "MEMBERS"], take: 100 });
}
async function createAnnouncement(s, institutionId, d) {
    const a = await (0, access_1.staffAccess)(s, institutionId, { write: true });
    if (d.classId ? !(0, access_1.classAbilities)(a, d.classId).publish : !(0, access_1.can)(a, "institution.announcements.publish"))
        throw (0, api_error_1.forbidden)("You can only post announcements to classes you teach.");
    if (d.classId && !(await findClass(s, institutionId, d.classId)))
        throw (0, api_error_1.notFound)("That class");
    const id = (0, posts_1.rid)();
    await s.tx.insert(t.institutionAnnouncement).values({ id, workspaceId: s.ctx.workspace.id, institutionId, authorId: s.ctx.actor.id, ...d });
    const students = d.classId
        ? await s.tx
            .select({ userId: t.studentRecord.userId })
            .from(t.studentRecord)
            .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.studentRecord.institutionId, institutionId), (0, drizzle_orm_1.eq)(t.studentRecord.status, "ACTIVE"), (0, drizzle_orm_1.isNotNull)(t.studentRecord.userId), (0, drizzle_orm_1.sql) `EXISTS (SELECT 1 FROM ${t.studentEnrollment} e WHERE e."studentId" = ${t.studentRecord.id} AND e."classId" = ${d.classId} AND e."endedAt" IS NULL)`))
        : [];
    await (0, access_1.record)(s.tx, s.ctx, {
        institutionId,
        action: "announcement.publish",
        target: ["announcement", id],
        summary: `Published “${d.title}”`,
        notify: students.map((x) => ({ userId: x.userId, text: `New class announcement from ${a.institution.name}`, href: `/workspace/student/${institutionId}` })),
    });
    return { ok: true };
}
async function deleteAnnouncement(s, institutionId, id) {
    const a = await (0, access_1.staffAccess)(s, institutionId, { write: true });
    const [row] = await s.tx
        .select()
        .from(t.institutionAnnouncement)
        .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.institutionAnnouncement.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.eq)(t.institutionAnnouncement.institutionId, institutionId), (0, drizzle_orm_1.eq)(t.institutionAnnouncement.id, id)))
        .limit(1);
    if (!row)
        throw (0, api_error_1.notFound)("That announcement");
    if (row.authorId !== s.ctx.actor.id)
        (0, access_1.need)(a, "institution.announcements.publish");
    await s.tx.delete(t.institutionAnnouncement).where((0, drizzle_orm_1.eq)(t.institutionAnnouncement.id, id));
    await (0, access_1.record)(s.tx, s.ctx, { institutionId, action: "announcement.delete", target: ["announcement", id], summary: `Deleted “${row.title}”` });
    return { ok: true };
}
// ------------------------------------------------------------------ resources
async function addResource(s, storage, institutionId, classId, d, file) {
    const a = await (0, access_1.staffAccess)(s, institutionId, { write: true });
    if (!(0, access_1.classAbilities)(a, classId).publish)
        throw (0, api_error_1.forbidden)("You can only add resources to classes you teach.");
    if (!(await findClass(s, institutionId, classId)))
        throw (0, api_error_1.notFound)("That class");
    if (!d.url && !file)
        throw (0, api_error_1.invalid)("Add a link or a file.");
    if (d.subjectId && !(await s.tx.select({ id: t.subject.id }).from(t.subject).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.subject.institutionId, institutionId), (0, drizzle_orm_1.eq)(t.subject.id, d.subjectId))).limit(1)).length)
        throw (0, api_error_1.notFound)("That subject");
    const id = (0, posts_1.rid)();
    await s.tx.insert(t.classResource).values({ id, workspaceId: s.ctx.workspace.id, institutionId, classId, addedById: s.ctx.actor.id, ...d });
    // A failed file save fails the request, and the transaction takes the resource back with it.
    if (file)
        await (0, files_1.savePrivateFile)(s, storage, file, { resourceId: id });
    await (0, access_1.record)(s.tx, s.ctx, { institutionId, action: "resource.add", target: ["resource", id], summary: `Added the resource “${d.title}”` });
    return getClass(s, institutionId, classId);
}
async function deleteResource(s, storage, institutionId, classId, id) {
    const a = await (0, access_1.staffAccess)(s, institutionId, { write: true });
    const row = await s.tx.query.classResource.findFirst({
        where: (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.classResource.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.eq)(t.classResource.institutionId, institutionId), (0, drizzle_orm_1.eq)(t.classResource.classId, classId), (0, drizzle_orm_1.eq)(t.classResource.id, id)),
        with: { file: true },
    });
    const abilities = (0, access_1.classAbilities)(a, classId);
    if (!row || !abilities.read)
        throw (0, api_error_1.notFound)("That resource");
    // Subject teachers remove their own; the class teacher and academic managers remove any.
    const manages = a.classes.get(classId)?.has("CLASS_TEACHER") || (0, access_1.can)(a, "institution.announcements.publish");
    if (!abilities.publish || (row.addedById !== s.ctx.actor.id && !manages))
        throw (0, api_error_1.forbidden)("You can only remove resources you added.");
    if (row.file)
        await (0, files_1.deletePrivateFile)(s, storage, row.file);
    await s.tx.delete(t.classResource).where((0, drizzle_orm_1.eq)(t.classResource.id, id));
    await (0, access_1.record)(s.tx, s.ctx, { institutionId, action: "resource.delete", target: ["resource", id], summary: `Removed the resource “${row.title}”` });
    return getClass(s, institutionId, classId);
}
// ------------------------------------------------------------------ overview
/** Counts from current rows, limited to what this person may see (null = not theirs to see). */
async function overview(s, institutionId) {
    const a = await (0, access_1.staffAccess)(s, institutionId);
    const ws = s.ctx.workspace.id;
    const when = (ok, q) => (ok ? q() : Promise.resolve(null));
    const verify = (0, access_1.can)(a, "institution.students.verify_enrollment");
    const myClasses = [...a.classes].filter(([, k]) => k.has("CLASS_TEACHER")).map(([id]) => id);
    const m = t.institutionMembership;
    const st = t.studentRecord;
    const staff = await when((0, access_1.can)(a, "institution.members.read"), () => n(s.tx.select({ n: (0, drizzle_orm_1.count)() }).from(m).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(m.workspaceId, ws), (0, drizzle_orm_1.eq)(m.institutionId, institutionId), (0, access_1.activeMembership)()))));
    const staffRequests = await when((0, access_1.can)(a, "institution.members.approve"), () => n(s.tx.select({ n: (0, drizzle_orm_1.count)() }).from(m).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(m.workspaceId, ws), (0, drizzle_orm_1.eq)(m.institutionId, institutionId), (0, drizzle_orm_1.eq)(m.status, "REQUESTED")))));
    const classes = await when((0, access_1.can)(a, "institution.classes.read"), () => n(s.tx.select({ n: (0, drizzle_orm_1.count)() }).from(t.classSection).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.classSection.workspaceId, ws), (0, drizzle_orm_1.eq)(t.classSection.institutionId, institutionId), (0, drizzle_orm_1.eq)(t.classSection.status, "ACTIVE")))));
    const students = await when((0, access_1.can)(a, "institution.students.read"), () => n(s.tx.select({ n: (0, drizzle_orm_1.count)() }).from(st).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(st.workspaceId, ws), (0, drizzle_orm_1.eq)(st.institutionId, institutionId), (0, drizzle_orm_1.eq)(st.status, "ACTIVE")))));
    const linkedStudents = await when((0, access_1.can)(a, "institution.students.read"), () => n(s.tx.select({ n: (0, drizzle_orm_1.count)() }).from(st).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(st.workspaceId, ws), (0, drizzle_orm_1.eq)(st.institutionId, institutionId), (0, drizzle_orm_1.eq)(st.status, "ACTIVE"), (0, drizzle_orm_1.isNotNull)(st.userId)))));
    const ec = t.enrollmentClaim;
    const claims = await when(verify || myClasses.length > 0, () => n(s.tx
        .select({ n: (0, drizzle_orm_1.count)() })
        .from(ec)
        .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(ec.workspaceId, ws), (0, drizzle_orm_1.eq)(ec.institutionId, institutionId), (0, drizzle_orm_1.inArray)(ec.status, ["PENDING", "NEEDS_INFO"]), verify ? undefined : (0, drizzle_orm_1.and)(myClasses.length ? (0, drizzle_orm_1.inArray)(ec.classId, myClasses) : (0, drizzle_orm_1.sql) `false`, (0, drizzle_orm_1.eq)(ec.escalated, false), (0, drizzle_orm_1.eq)(ec.flagged, false))))));
    const gl = t.guardianLink;
    const guardians = await when((0, access_1.can)(a, "institution.guardians.review"), () => n(s.tx.select({ n: (0, drizzle_orm_1.count)() }).from(gl).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(gl.workspaceId, ws), (0, drizzle_orm_1.eq)(gl.institutionId, institutionId), (0, drizzle_orm_1.inArray)(gl.status, ["REQUESTED", "PENDING_REVIEW"])))));
    return { staff, staffRequests, classes, students, linkedStudents, claims, guardians };
}
//# sourceMappingURL=academics.js.map