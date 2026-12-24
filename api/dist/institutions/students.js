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
exports.importStudents = void 0;
exports.listStudents = listStudents;
exports.createStudents = createStudents;
exports.moveStudent = moveStudent;
exports.setStudentStatus = setStudentStatus;
exports.issueEnrollmentCode = issueEnrollmentCode;
exports.enrollmentOptions = enrollmentOptions;
exports.createClaim = createClaim;
exports.updateMyClaim = updateMyClaim;
exports.studentWorkspace = studentWorkspace;
exports.listClaims = listClaims;
exports.decideClaim = decideClaim;
const drizzle_orm_1 = require("drizzle-orm");
const t = __importStar(require("../db/schema"));
const api_error_1 = require("../common/api-error");
const graph_1 = require("../social/graph");
const messages_1 = require("../social/messages");
const posts_1 = require("../social/posts");
const access_1 = require("./access");
const classroom_1 = require("./classroom");
const OPEN = ["PENDING", "NEEDS_INFO"];
/** Current enrollments (with class labels) of some students, by student id. */
async function currentOf(s, studentIds) {
    if (!studentIds.length)
        return new Map();
    const rows = await s.tx
        .select({ studentId: t.studentEnrollment.studentId, classId: t.studentEnrollment.classId, rollNumber: t.studentEnrollment.rollNumber, grade: t.classSection.grade, section: t.classSection.section })
        .from(t.studentEnrollment)
        .innerJoin(t.classSection, (0, drizzle_orm_1.eq)(t.classSection.id, t.studentEnrollment.classId))
        .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.inArray)(t.studentEnrollment.studentId, studentIds), (0, drizzle_orm_1.isNull)(t.studentEnrollment.endedAt)));
    return new Map(rows.map((r) => [r.studentId, { classId: r.classId, rollNumber: r.rollNumber, class: { id: r.classId, grade: r.grade, section: r.section } }]));
}
const enrolledIn = (classIds) => classIds.length
    ? (0, drizzle_orm_1.sql) `EXISTS (SELECT 1 FROM ${t.studentEnrollment} e WHERE e."studentId" = ${t.studentRecord.id} AND e."endedAt" IS NULL AND e."classId" IN (${drizzle_orm_1.sql.join(classIds.map((c) => (0, drizzle_orm_1.sql) `${c}`), (0, drizzle_orm_1.sql) `, `)}))`
    : (0, drizzle_orm_1.sql) `false`;
// ------------------------------------------------------------------ roster
async function listStudents(s, institutionId, f) {
    const a = await (0, access_1.staffAccess)(s, institutionId);
    const all = (0, access_1.can)(a, "institution.students.read");
    if (f.classId ? !(0, access_1.classAbilities)(a, f.classId).roster : !all)
        throw (0, api_error_1.forbidden)("You can only see students in classes you teach.");
    const records = all || (!!f.classId && (0, access_1.classAbilities)(a, f.classId).records);
    const offset = Math.max(0, Number.parseInt(f.cursor ?? "0", 10) || 0);
    const q = f.q.trim();
    const like = `%${(0, messages_1.likeEscape)(q)}%`;
    const rows = await s.tx.query.studentRecord.findMany({
        where: (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.studentRecord.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.eq)(t.studentRecord.institutionId, institutionId), f.classId ? (0, drizzle_orm_1.and)((0, drizzle_orm_1.ne)(t.studentRecord.status, "WITHDRAWN"), enrolledIn([f.classId])) : undefined, q ? (0, drizzle_orm_1.or)((0, drizzle_orm_1.ilike)(t.studentRecord.fullName, like), records ? (0, drizzle_orm_1.ilike)(t.studentRecord.admissionNo, like) : undefined) : undefined),
        with: { user: graph_1.userCard },
        orderBy: [(0, drizzle_orm_1.asc)(t.studentRecord.fullName), (0, drizzle_orm_1.asc)(t.studentRecord.id)],
        offset,
        limit: 101,
    });
    const page = rows.slice(0, 100);
    const enr = await currentOf(s, page.map((r) => r.id));
    return {
        items: page.map((r) => {
            const e = enr.get(r.id);
            return {
                id: r.id,
                fullName: r.fullName,
                status: r.status,
                classId: e?.classId ?? null,
                className: e ? (0, classroom_1.classLabel)(e.class) : null,
                rollNumber: e?.rollNumber ?? "",
                // Subject teachers see names and roll numbers only.
                record: records
                    ? { admissionNo: r.admissionNo, birthDate: (0, access_1.day)(r.birthDate), account: r.user ? (0, graph_1.toUserDTO)(r.user) : null, codePending: !!r.claimCodeHash && r.claimCodeExpiresAt > new Date() }
                    : null,
            };
        }),
        nextCursor: rows.length > 100 ? String(offset + 100) : null,
    };
}
async function manage(s, institutionId) {
    const a = await (0, access_1.staffAccess)(s, institutionId, { write: true });
    (0, access_1.need)(a, "institution.students.manage");
    return a;
}
async function openClass(s, institutionId, id) {
    const [c] = await s.tx
        .select()
        .from(t.classSection)
        .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.classSection.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.eq)(t.classSection.institutionId, institutionId), (0, drizzle_orm_1.eq)(t.classSection.id, id), (0, drizzle_orm_1.ne)(t.classSection.status, "ARCHIVED")))
        .limit(1);
    if (!c)
        throw (0, api_error_1.notFound)("That class");
    return c;
}
async function student(s, institutionId, id) {
    const [r] = await s.tx.select().from(t.studentRecord).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.studentRecord.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.eq)(t.studentRecord.institutionId, institutionId), (0, drizzle_orm_1.eq)(t.studentRecord.id, id))).limit(1);
    if (!r)
        throw (0, api_error_1.notFound)("That student");
    const e = (await currentOf(s, [r.id])).get(r.id);
    return { ...r, enrollments: e ? [e] : [] };
}
async function createStudents(s, institutionId, rows) {
    await manage(s, institutionId);
    for (const id of new Set(rows.map((r) => r.classId)))
        if (id)
            await openClass(s, institutionId, id);
    const base = { workspaceId: s.ctx.workspace.id, institutionId };
    try {
        await s.tx.transaction(async (tx) => {
            const made = await tx
                .insert(t.studentRecord)
                .values(rows.map((r) => ({ id: (0, posts_1.rid)(), ...base, admissionNo: r.admissionNo, fullName: r.fullName, birthDate: r.birthDate ? new Date(r.birthDate) : null, updatedAt: new Date() })))
                .returning({ id: t.studentRecord.id, admissionNo: t.studentRecord.admissionNo });
            const ids = new Map(made.map((m) => [m.admissionNo, m.id]));
            const enrol = rows.filter((r) => r.classId).map((r) => ({ id: (0, posts_1.rid)(), ...base, studentId: ids.get(r.admissionNo), classId: r.classId, rollNumber: r.rollNumber }));
            if (enrol.length)
                await tx.insert(t.studentEnrollment).values(enrol);
            await (0, access_1.record)(tx, s.ctx, { institutionId, action: "student.create", target: ["student", made.length === 1 ? made[0].id : "import"], summary: `Added ${made.length} student record${made.length === 1 ? "" : "s"}` });
        });
    }
    catch (e) {
        if ((0, messages_1.isUnique)(e))
            throw new api_error_1.ApiError("CONFLICT", "An admission number or class roll number is already in use. Nothing was added.");
        throw e;
    }
    return { added: rows.length };
}
const importStudents = (s, institutionId, d) => createStudents(s, institutionId, d.rows.map((r) => ({ ...r, classId: d.classId })));
exports.importStudents = importStudents;
/** Moves a student to another class; the old enrollment is kept as history and stops giving access. */
async function moveStudent(s, institutionId, studentId, d) {
    const a = await manage(s, institutionId);
    const st = await student(s, institutionId, studentId);
    const c = await openClass(s, institutionId, d.classId);
    if (st.status === "WITHDRAWN")
        throw (0, api_error_1.invalid)("This student has left. Reactivate the record first.");
    await s.tx.update(t.studentEnrollment).set({ endedAt: new Date(), endReason: "transferred" }).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.studentEnrollment.studentId, studentId), (0, drizzle_orm_1.isNull)(t.studentEnrollment.endedAt)));
    await s.tx.insert(t.studentEnrollment).values({ id: (0, posts_1.rid)(), workspaceId: s.ctx.workspace.id, institutionId, studentId, classId: c.id, rollNumber: d.rollNumber });
    await (0, access_1.record)(s.tx, s.ctx, {
        institutionId,
        action: "student.transfer",
        target: ["student", studentId],
        summary: `Moved a student to ${(0, classroom_1.classLabel)(c)}`,
        notify: st.userId ? [{ userId: st.userId, text: `Your class at ${a.institution.name} changed.`, href: `/workspace/student/${institutionId}` }] : [],
    });
    return { ok: true };
}
/** suspend / reactivate / withdraw the record, or unlink the student's account from it. */
async function setStudentStatus(s, institutionId, studentId, action) {
    const a = await manage(s, institutionId);
    const st = await student(s, institutionId, studentId);
    if (action === "unlink") {
        (0, access_1.changed)(await s.tx.update(t.studentRecord).set({ userId: null, linkedAt: null, updatedAt: new Date() }).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.studentRecord.id, studentId), (0, drizzle_orm_1.isNotNull)(t.studentRecord.userId))), "No account is linked to this student.");
    }
    else {
        const status = { suspend: "SUSPENDED", reactivate: "ACTIVE", withdraw: "WITHDRAWN" }[action];
        (0, access_1.changed)(await s.tx.update(t.studentRecord).set({ status, updatedAt: new Date() }).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.studentRecord.id, studentId), (0, drizzle_orm_1.ne)(t.studentRecord.status, status))));
        if (action === "withdraw")
            await s.tx.update(t.studentEnrollment).set({ endedAt: new Date(), endReason: "withdrawn" }).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.studentEnrollment.studentId, studentId), (0, drizzle_orm_1.isNull)(t.studentEnrollment.endedAt)));
    }
    const guardians = action === "unlink"
        ? []
        : await s.tx.select({ guardianId: t.guardianLink.guardianId }).from(t.guardianLink).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.guardianLink.studentId, studentId), (0, drizzle_orm_1.eq)(t.guardianLink.status, "ACTIVE"), (0, drizzle_orm_1.isNotNull)(t.guardianLink.guardianId)));
    const notice = `Student access at ${a.institution.name} was ${action === "reactivate" ? "restored" : "changed"}.`;
    await (0, access_1.record)(s.tx, s.ctx, {
        institutionId,
        action: `student.${action}`,
        target: ["student", studentId],
        summary: `${{ suspend: "Suspended", reactivate: "Reactivated", withdraw: "Withdrew", unlink: "Unlinked the account of" }[action]} a student`,
        notify: [...(st.userId ? [st.userId] : []), ...guardians.map((g) => g.guardianId)].map((userId) => ({ userId, text: notice, href: "/workspace" })),
    });
    return { ok: true };
}
/** A new one-time enrollment code (replacing any earlier one). Shown once; only its hash is kept. */
async function issueEnrollmentCode(s, institutionId, studentId) {
    const a = await (0, access_1.staffAccess)(s, institutionId, { write: true });
    const st = await student(s, institutionId, studentId);
    const classId = st.enrollments[0]?.classId;
    if (!(0, access_1.can)(a, "institution.students.verify_enrollment") && !(classId && a.classes.get(classId)?.has("CLASS_TEACHER")))
        throw (0, api_error_1.forbidden)("Only the class teacher or registrar can issue enrollment codes.");
    if (st.userId)
        throw (0, api_error_1.invalid)("This student already has a linked account.");
    const c = (0, access_1.newCode)();
    (0, access_1.changed)(await s.tx
        .update(t.studentRecord)
        .set({ claimCodeHash: c.hash, claimCodeExpiresAt: c.expiresAt, updatedAt: new Date() })
        .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.studentRecord.id, studentId), (0, drizzle_orm_1.isNull)(t.studentRecord.userId), (0, drizzle_orm_1.eq)(t.studentRecord.status, "ACTIVE"))));
    await (0, access_1.record)(s.tx, s.ctx, { institutionId, action: "student.issue_code", target: ["student", studentId], summary: "Issued an enrollment code" });
    return { code: c.code, expiresAt: c.expiresAt.toISOString() };
}
// ------------------------------------------------------------------ the student's side
/** Class names a student can pick from. No teachers, no rosters. */
async function enrollmentOptions(s, slug) {
    const [inst] = await s.tx
        .select({ id: t.institution.id, name: t.institution.name })
        .from(t.institution)
        .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.institution.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.eq)(t.institution.slug, slug), (0, drizzle_orm_1.eq)(t.institution.status, "VERIFIED"), (0, drizzle_orm_1.eq)(t.institution.acceptsEnrollmentClaims, true)))
        .limit(1);
    if (!inst)
        throw (0, api_error_1.notFound)("That institution");
    const classes = await s.tx
        .select({ c: t.classSection, year: t.academicYear.name })
        .from(t.classSection)
        .innerJoin(t.academicYear, (0, drizzle_orm_1.eq)(t.academicYear.id, t.classSection.yearId))
        .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.classSection.institutionId, inst.id), (0, drizzle_orm_1.eq)(t.classSection.status, "ACTIVE")))
        .orderBy((0, drizzle_orm_1.asc)(t.classSection.grade), (0, drizzle_orm_1.asc)(t.classSection.section));
    return { name: inst.name, classes: classes.map(({ c, year }) => ({ id: c.id, label: `${(0, classroom_1.classLabel)(c)} (${year})` })) };
}
async function reviewersOf(s, institutionId, classId) {
    return [...(await (0, access_1.staffWith)(s.tx, institutionId, "institution.students.verify_enrollment")), ...(classId ? await (0, access_1.classTeachers)(s.tx, classId) : [])];
}
async function createClaim(s, slug, d) {
    // Also caps guesses at enrollment codes.
    await s.limit(`enroll:${s.ctx.actor.id}`, 10, 3600, "Too many enrollment attempts. Try again in an hour.");
    const [inst] = await s.tx.select().from(t.institution).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.institution.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.eq)(t.institution.slug, slug), (0, drizzle_orm_1.eq)(t.institution.status, "VERIFIED"))).limit(1);
    if (!inst)
        throw (0, api_error_1.notFound)("That institution");
    if (!inst.acceptsEnrollmentClaims)
        throw (0, api_error_1.forbidden)("This institution isn’t taking enrollment requests right now.");
    const [mine] = await s.tx.select({ id: t.studentRecord.id }).from(t.studentRecord).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.studentRecord.institutionId, inst.id), (0, drizzle_orm_1.eq)(t.studentRecord.userId, s.ctx.actor.id))).limit(1);
    if (mine)
        throw new api_error_1.ApiError("CONFLICT", "Your account is already linked here.");
    if (!d.code && !d.classId)
        throw (0, api_error_1.invalid)("Choose your class, or enter the code your institution gave you.");
    if (d.classId && !(await s.tx.select({ id: t.classSection.id }).from(t.classSection).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.classSection.institutionId, inst.id), (0, drizzle_orm_1.eq)(t.classSection.id, d.classId), (0, drizzle_orm_1.eq)(t.classSection.status, "ACTIVE"))).limit(1)).length)
        throw (0, api_error_1.notFound)("That class");
    let verified = null;
    if (d.code) {
        // Uses the code up (once, if valid) and says which record and class it was for.
        const rows = (await s.tx.execute((0, drizzle_orm_1.sql) `SELECT * FROM rls.use_enrollment_code(${inst.id}, ${(0, access_1.hashCode)(d.code)})`)).rows;
        if (!rows[0])
            throw (0, api_error_1.invalid)("That code isn’t valid here or has expired. Ask your institution for a new one.");
        verified = { id: rows[0].studentId, classId: rows[0].classId ?? null };
    }
    const classId = verified ? verified.classId : (d.classId ?? null);
    const id = (0, posts_1.rid)();
    try {
        await s.tx.transaction((tx) => tx.insert(t.enrollmentClaim).values({
            id,
            workspaceId: s.ctx.workspace.id,
            institutionId: inst.id,
            userId: s.ctx.actor.id,
            classId,
            fullName: d.fullName,
            admissionNo: d.admissionNo,
            rollNumber: d.rollNumber,
            note: d.note,
            studentId: verified?.id ?? null,
            codeVerified: !!verified,
            updatedAt: new Date(),
        }));
    }
    catch (e) {
        if ((0, messages_1.isUnique)(e))
            throw new api_error_1.ApiError("CONFLICT", "You already have an enrollment request here.");
        throw e;
    }
    await (0, access_1.record)(s.tx, s.ctx, {
        institutionId: inst.id,
        action: "enrollment.request",
        target: ["claim", id],
        summary: "New enrollment request",
        notify: [
            ...(await reviewersOf(s, inst.id, classId)).filter((u) => u !== s.ctx.actor.id).map((userId) => ({ userId, text: `New enrollment request at ${inst.name}`, href: `/workspace/institution/${inst.id}/enrollment` })),
            { userId: s.ctx.actor.id, text: `Your enrollment request to ${inst.name} is waiting for verification.`, href: "/workspace" },
        ],
    });
    return { status: "PENDING" };
}
const claimFrom = (id, from, data, s) => s.tx
    .update(t.enrollmentClaim)
    .set({ ...data, updatedAt: new Date() })
    .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.enrollmentClaim.id, id), (0, drizzle_orm_1.inArray)(t.enrollmentClaim.status, from)));
async function updateMyClaim(s, claimId, d) {
    const c = await s.tx.query.enrollmentClaim.findFirst({
        where: (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.enrollmentClaim.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.eq)(t.enrollmentClaim.id, claimId), (0, drizzle_orm_1.eq)(t.enrollmentClaim.userId, s.ctx.actor.id)),
        with: { institution: { columns: { name: true } } },
    });
    if (!c)
        throw (0, api_error_1.notFound)("That request");
    if (d.action === "answer" && !d.note)
        throw (0, api_error_1.invalid)("Write your answer first.");
    // Who to tell, asked before the change (it may end what the database lets this person see).
    const reviewers = d.action === "answer" ? await reviewersOf(s, c.institutionId, c.classId) : [];
    if (d.action === "cancel")
        (0, access_1.changed)(await claimFrom(c.id, OPEN, { status: "CANCELED" }, s));
    else
        (0, access_1.changed)(await claimFrom(c.id, ["NEEDS_INFO"], { status: "PENDING", note: d.note }, s));
    await (0, access_1.record)(s.tx, s.ctx, {
        institutionId: c.institutionId,
        action: `enrollment.${d.action}`,
        target: ["claim", c.id],
        summary: d.action === "cancel" ? "An enrollment request was canceled" : "A student answered a question about their enrollment request",
        notify: reviewers.map((userId) => ({ userId, text: `An enrollment request at ${c.institution.name} has new information.`, href: `/workspace/institution/${c.institutionId}/enrollment` })),
    });
    return { ok: true };
}
/** The student's own class: teachers, announcements and resources. Never the roster. */
async function studentWorkspace(s, institutionId) {
    const st = await (0, classroom_1.myStudentRecord)(s, institutionId);
    const classId = st.enrollments[0]?.classId ?? null;
    const cls = classId ? await (0, classroom_1.classSummary)(s, institutionId, classId) : null;
    const announcements = await (0, classroom_1.announcementsFor)(s, institutionId, { classIds: classId ? [classId] : [], audiences: ["PUBLIC", "MEMBERS"] });
    const resources = classId ? await (0, classroom_1.resourcesFor)(s, institutionId, classId) : [];
    const guardians = await s.tx
        .select()
        .from(t.guardianLink)
        .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.guardianLink.studentId, st.id), (0, drizzle_orm_1.notInArray)(t.guardianLink.status, ["REJECTED", "REVOKED"])))
        .orderBy((0, drizzle_orm_1.asc)(t.guardianLink.createdAt));
    return {
        institution: { id: st.institution.id, slug: st.institution.slug, name: st.institution.name },
        student: { fullName: st.fullName, admissionNo: st.admissionNo, rollNumber: st.enrollments[0]?.rollNumber ?? "" },
        class: cls && { id: cls.id, label: cls.label, year: cls.year, program: cls.program, teachers: cls.teachers.map((x) => ({ kind: x.kind, name: x.name, subject: x.subject })) },
        announcements,
        resources,
        guardians: guardians.map((g) => ({ id: g.id, name: g.guardianName, relationship: g.relationship, status: g.status, consented: !!g.studentConsentAt })),
    };
}
// ------------------------------------------------------------------ staff review
async function listClaims(s, institutionId, f) {
    const a = await (0, access_1.staffAccess)(s, institutionId);
    const all = (0, access_1.can)(a, "institution.students.verify_enrollment");
    const mine = [...a.classes].filter(([, k]) => k.has("CLASS_TEACHER")).map(([id]) => id);
    if (!all && !mine.length)
        throw (0, api_error_1.forbidden)("Enrollment requests are reviewed by class teachers and the registrar.");
    if (f.classId && !(0, access_1.classAbilities)(a, f.classId).reviewEnrollment)
        throw (0, api_error_1.forbidden)("You can only review requests for your own class.");
    const ec = t.enrollmentClaim;
    const visible = all
        ? f.classId
            ? (0, drizzle_orm_1.eq)(ec.classId, f.classId)
            : undefined
        : (0, drizzle_orm_1.and)((0, drizzle_orm_1.inArray)(ec.classId, f.classId ? [f.classId] : mine), (0, drizzle_orm_1.eq)(ec.escalated, false), (0, drizzle_orm_1.eq)(ec.flagged, false));
    const rows = await s.tx.query.enrollmentClaim.findMany({
        where: (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(ec.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.eq)(ec.institutionId, institutionId), f.closed ? (0, drizzle_orm_1.notInArray)(ec.status, [...OPEN]) : (0, drizzle_orm_1.inArray)(ec.status, [...OPEN]), visible),
        with: { user: graph_1.userCard, class: { columns: { grade: true, section: true } } },
        orderBy: [f.closed ? (0, drizzle_orm_1.desc)(ec.createdAt) : (0, drizzle_orm_1.asc)(ec.createdAt)],
        limit: 100,
    });
    const matchConds = rows.flatMap((r) => [
        (0, drizzle_orm_1.sql) `lower(${t.studentRecord.fullName}) = lower(${r.fullName})`,
        ...(r.studentId ? [(0, drizzle_orm_1.eq)(t.studentRecord.id, r.studentId)] : []),
        ...(r.admissionNo ? [(0, drizzle_orm_1.eq)(t.studentRecord.admissionNo, r.admissionNo)] : []),
        ...(r.rollNumber && r.classId
            ? [(0, drizzle_orm_1.sql) `EXISTS (SELECT 1 FROM ${t.studentEnrollment} e WHERE e."studentId" = ${t.studentRecord.id} AND e."classId" = ${r.classId} AND e."rollNumber" = ${r.rollNumber} AND e."endedAt" IS NULL)`]
            : []),
    ]);
    const found = f.closed || !rows.length
        ? []
        : await s.tx
            .select()
            .from(t.studentRecord)
            .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.studentRecord.institutionId, institutionId), (0, drizzle_orm_1.eq)(t.studentRecord.status, "ACTIVE"), all ? undefined : enrolledIn(mine), (0, drizzle_orm_1.or)(...matchConds)))
            .limit(500);
    const enr = await currentOf(s, found.map((x) => x.id));
    const candidates = found.map((x) => ({ ...x, e: enr.get(x.id) }));
    const same = (x, y) => x.toLowerCase() === y.toLowerCase();
    return rows.map((r) => {
        const matches = candidates
            .map((st) => {
            const e = st.e;
            const on = [
                r.codeVerified && r.studentId === st.id && "one-time code",
                r.admissionNo && r.admissionNo === st.admissionNo && "admission number",
                r.rollNumber && e?.classId === r.classId && e?.rollNumber === r.rollNumber && "roll number",
                same(r.fullName, st.fullName) && "name",
            ].filter((x) => !!x);
            return { id: st.id, fullName: st.fullName, admissionNo: st.admissionNo, rollNumber: e?.rollNumber ?? "", className: e ? (0, classroom_1.classLabel)(e.class) : null, linked: !!st.userId, on };
        })
            .filter((m) => m.on.length && (!r.codeVerified || m.id === r.studentId))
            .sort((x, y) => y.on.length - x.on.length)
            .slice(0, 5);
        const warnings = [
            !f.closed && !matches.length && "No roster record matches what was entered.",
            matches[0]?.linked && "The closest record is already linked to another account.",
            matches[0] && !same(matches[0].fullName, r.fullName) && "The name differs from the roster record.",
            rows.some((o) => o.id !== r.id && ((!!r.admissionNo && o.admissionNo === r.admissionNo) || (!!r.rollNumber && o.rollNumber === r.rollNumber && o.classId === r.classId))) &&
                "Someone else entered the same number.",
            r.flagged && "Flagged as suspicious.",
        ].filter((w) => !!w);
        return {
            id: r.id, status: r.status, user: (0, graph_1.toUserDTO)(r.user), fullName: r.fullName, admissionNo: r.admissionNo, rollNumber: r.rollNumber, note: r.note,
            classId: r.classId, className: r.class ? (0, classroom_1.classLabel)(r.class) : null, codeVerified: r.codeVerified, escalated: r.escalated, flagged: r.flagged,
            method: r.method, reviewMessage: r.reviewMessage, createdAt: r.createdAt.toISOString(), matches, warnings,
        };
    });
}
async function decideClaim(s, institutionId, claimId, d) {
    const a = await (0, access_1.staffAccess)(s, institutionId, { write: true });
    const [c] = await s.tx.select().from(t.enrollmentClaim).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.enrollmentClaim.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.eq)(t.enrollmentClaim.institutionId, institutionId), (0, drizzle_orm_1.eq)(t.enrollmentClaim.id, claimId))).limit(1);
    const registrar = (0, access_1.can)(a, "institution.students.verify_enrollment");
    const teachesClass = (id) => !!id && !!a.classes.get(id)?.has("CLASS_TEACHER");
    // Another class's request doesn't exist for this teacher, whatever id they send.
    if (!c || (!registrar && (!teachesClass(c.classId) || c.escalated || c.flagged)))
        throw (0, api_error_1.notFound)("That enrollment request");
    if (c.userId === s.ctx.actor.id)
        throw (0, api_error_1.forbidden)("You can’t decide your own enrollment request.");
    const href = `/workspace/student/${institutionId}`;
    const tell = (text, to = "/workspace") => [{ userId: c.userId, text, href: to }];
    const log = (action, summary, notify = []) => (0, access_1.record)(s.tx, s.ctx, { institutionId, action: `enrollment.${action}`, target: ["claim", c.id], summary, notify });
    const reviewed = { reviewedById: s.ctx.actor.id, reviewMessage: d.message };
    if (d.action === "approve") {
        const studentId = c.codeVerified ? c.studentId : d.studentId;
        if (!studentId)
            throw (0, api_error_1.invalid)("Choose the roster record this student matches.");
        const method = c.codeVerified ? "code" : d.method;
        if (!method)
            throw (0, api_error_1.invalid)("Say how you confirmed the student’s identity. A roll number alone isn’t enough.");
        const [st] = await s.tx.select().from(t.studentRecord).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.studentRecord.institutionId, institutionId), (0, drizzle_orm_1.eq)(t.studentRecord.id, studentId))).limit(1);
        const e = st ? (await currentOf(s, [st.id])).get(st.id) : undefined;
        if (!st || (!registrar && !teachesClass(e?.classId)))
            throw (0, api_error_1.notFound)("That student record");
        (0, access_1.changed)(await claimFrom(c.id, OPEN, { status: "APPROVED", studentId, method, ...reviewed }, s));
        (0, access_1.changed)(await s.tx
            .update(t.studentRecord)
            .set({ userId: c.userId, linkedAt: new Date(), claimCodeHash: null, claimCodeExpiresAt: null, updatedAt: new Date() })
            .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.studentRecord.id, studentId), (0, drizzle_orm_1.isNull)(t.studentRecord.userId), (0, drizzle_orm_1.eq)(t.studentRecord.status, "ACTIVE"))), "That roster record is already linked to an account, or isn’t active.");
        await log("approve", `Approved an enrollment (verified by ${method.replace("_", " ")})`, tell(`${a.institution.name} verified your enrollment.`, href));
    }
    else if (d.action === "reject" || d.action === "duplicate") {
        (0, access_1.changed)(await claimFrom(c.id, OPEN, { status: d.action === "reject" ? "REJECTED" : "DUPLICATE", ...reviewed }, s));
        await log(d.action, d.action === "reject" ? "Rejected an enrollment request" : "Closed a duplicate enrollment request", tell(`${a.institution.name} didn’t approve your enrollment request.`));
    }
    else if (d.action === "request_info") {
        if (!d.message)
            throw (0, api_error_1.invalid)("Say what the student should provide.");
        (0, access_1.changed)(await claimFrom(c.id, OPEN, { status: "NEEDS_INFO", ...reviewed }, s));
        await log("request_info", "Asked a student for more information", tell(`${a.institution.name} needs more information about your enrollment.`));
    }
    else {
        const flag = d.action === "flag" ? { flagged: true } : { escalated: true };
        (0, access_1.changed)(await claimFrom(c.id, OPEN, { ...flag, reviewMessage: d.message }, s));
        const registrars = await (0, access_1.staffWith)(s.tx, institutionId, "institution.students.verify_enrollment");
        await log(d.action, d.action === "flag" ? "Flagged an enrollment request as suspicious" : "Escalated an enrollment request to the registrar", registrars.filter((u) => u !== s.ctx.actor.id).map((userId) => ({ userId, text: `An enrollment request at ${a.institution.name} needs the registrar.`, href: `/workspace/institution/${institutionId}/enrollment` })));
    }
    return { ok: true };
}
//# sourceMappingURL=students.js.map