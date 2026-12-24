"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.normalizeCode = exports.resourceSchema = exports.announcementSchema = exports.decideGuardianSchema = exports.acceptGuardianSchema = exports.guardianDetailsSchema = exports.decideClaimSchema = exports.enrollmentClaimSchema = exports.moveStudentSchema = exports.importStudentsSchema = exports.studentSchema = exports.assignTeacherSchema = exports.updateClassSchema = exports.createClassSchema = exports.structureSchemas = exports.STRUCTURE_KINDS = exports.memberStatusSchema = exports.memberRolesSchema = exports.reviewMemberSchema = exports.inviteMemberSchema = exports.membershipRequestSchema = exports.institutionProfileSchema = exports.approveApplicationSchema = exports.optionalNoteSchema = exports.reviewNoteSchema = exports.submitSchema = exports.APPLICATION_REQUIRED = exports.applicationDraftSchema = exports.CONSENT_VERSION = exports.EVIDENCE_KINDS = exports.GUARDIAN_SCOPES = exports.RELATIONSHIP_METHODS = exports.ENROLLMENT_METHODS = exports.BADGE_MEANING = exports.INSTITUTION_TYPES = exports.rolesWith = exports.permissionsOf = exports.ROLE_KEYS = exports.ROLE_TEMPLATES = exports.PERMISSIONS = void 0;
exports.normalizePhone = normalizePhone;
exports.isAdult = isAdult;
exports.studentAllowsGuardian = studentAllowsGuardian;
/**
 * Institution ecosystem vocabulary shared by the API and the UI: permissions, role templates,
 * labels and validation. Deciding who may do what happens only on the server
 * (src/server/institutions/access.ts); the UI uses these to hide what wouldn't work.
 */
const zod_1 = require("zod");
const schemas_1 = require("./schemas");
const text_1 = require("./text");
// ------------------------------------------------------------------ permissions & roles
exports.PERMISSIONS = [
    "institution.profile.update",
    "institution.members.read",
    "institution.members.invite",
    "institution.members.approve",
    "institution.members.revoke",
    "institution.roles.manage",
    "institution.structure.manage",
    "institution.classes.read",
    "institution.classes.create",
    "institution.classes.update",
    "institution.classes.assign_teacher",
    "institution.students.read",
    "institution.students.manage",
    "institution.students.verify_enrollment",
    "institution.guardians.review",
    "institution.announcements.publish",
    "institution.audit.read",
];
const p = (...names) => names.map((n) => `institution.${n}`);
/**
 * Institution-wide permissions per role. Teachers get none here: what they can do comes from
 * the classes they are assigned to. Roles for modules that don't exist yet carry no access.
 */
exports.ROLE_TEMPLATES = {
    OWNER: { label: "Institution owner", permissions: [...exports.PERMISSIONS] },
    PRINCIPAL: { label: "Principal / head of institution", permissions: exports.PERMISSIONS.filter((x) => x !== "institution.roles.manage") },
    ACADEMIC_DIRECTOR: { label: "Academic director", permissions: p("members.read", "structure.manage", "classes.read", "classes.create", "classes.update", "classes.assign_teacher", "students.read", "announcements.publish") },
    DEPARTMENT_HEAD: { label: "Department head", permissions: p("members.read", "classes.read") },
    REGISTRAR: { label: "Registrar", permissions: p("members.read", "classes.read", "students.read", "students.manage", "students.verify_enrollment", "guardians.review") },
    ADMISSIONS_OFFICER: { label: "Admissions officer", permissions: p("classes.read", "students.read", "students.manage") },
    WELFARE_OFFICER: { label: "Student welfare officer", permissions: p("students.read", "guardians.review") },
    CLASS_TEACHER: { label: "Class teacher", permissions: [] },
    SUBJECT_TEACHER: { label: "Subject teacher", permissions: [] },
    EXAM_OFFICER: { label: "Examination officer", permissions: [] },
    ATTENDANCE_COORDINATOR: { label: "Attendance coordinator", permissions: [] },
    TIMETABLE_COORDINATOR: { label: "Timetable coordinator", permissions: [] },
    FINANCE_OFFICER: { label: "Finance officer", permissions: [] },
    ACCOUNTS_CLERK: { label: "Accounts clerk", permissions: [] },
    LIBRARIAN: { label: "Librarian", permissions: [] },
    TRANSPORT_COORDINATOR: { label: "Transport coordinator", permissions: [] },
    HOSTEL_ADMIN: { label: "Hostel administrator", permissions: [] },
    SUPPORT_STAFF: { label: "Support staff", permissions: [] },
};
exports.ROLE_KEYS = Object.keys(exports.ROLE_TEMPLATES);
const permissionsOf = (roles) => new Set(roles.flatMap((r) => (r in exports.ROLE_TEMPLATES ? exports.ROLE_TEMPLATES[r].permissions : [])));
exports.permissionsOf = permissionsOf;
const rolesWith = (perm) => exports.ROLE_KEYS.filter((r) => exports.ROLE_TEMPLATES[r].permissions.includes(perm));
exports.rolesWith = rolesWith;
// ------------------------------------------------------------------ labels
exports.INSTITUTION_TYPES = {
    SCHOOL: "School",
    COLLEGE: "College",
    UNIVERSITY: "University",
    COACHING: "Coaching institute",
    TRAINING: "Training organization",
    OTHER: "Educational organization",
};
exports.BADGE_MEANING = "iSchoolie has verified this institution's identity and authorized representation.";
exports.ENROLLMENT_METHODS = {
    in_person: "Checked in person with the student",
    registrar_record: "Confirmed against the registrar's identity records",
    official_contact: "Confirmed through the contact on the official record",
};
exports.RELATIONSHIP_METHODS = {
    admission_record: "Named as guardian on the admission record",
    legal_document: "Reviewed a legal or guardianship document",
    in_person: "Confirmed in person with the family",
};
exports.GUARDIAN_SCOPES = {
    CLASS: "Class and teachers",
    ANNOUNCEMENTS: "Announcements",
    RESOURCES: "Learning resources",
};
exports.EVIDENCE_KINDS = {
    registration: "Registration or recognition document",
    letter: "Official institutional letter",
    authorization: "Proof the representative is authorized",
    other: "Other evidence",
};
exports.CONSENT_VERSION = "2026-12";
// ------------------------------------------------------------------ validation
const line = (max, label, min = 0) => zod_1.z
    .string()
    .max(max * 4)
    .transform((s) => (0, text_1.normalizeText)(s).replace(/\s+/g, " ").trim())
    .refine((s) => s.length >= min, `${label} is required.`)
    .refine((s) => s.length <= max, `${label} must be ${max} characters or fewer.`);
const text = (max, label, min = 0) => zod_1.z
    .string()
    .max(max * 4)
    .transform((s) => (0, text_1.normalizeText)(s).trim())
    .refine((s) => s.length >= min, `${label} is required.`)
    .refine((s) => s.length <= max, `${label} must be ${max} characters or fewer.`);
const url = zod_1.z
    .string()
    .max(300)
    .transform((s) => s.trim())
    .refine((s) => s === "" || !!(0, text_1.safeHref)(s), "Enter a full web address starting with https://.")
    .transform((s) => (s === "" ? "" : (0, text_1.safeHref)(s)));
const email = zod_1.z
    .string()
    .max(254)
    .transform((s) => s.trim().toLowerCase())
    .refine((s) => s === "" || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s), "Enter a valid email address.");
/** E.164, or null. The country code is required: guessing one could reach a stranger. */
function normalizePhone(raw) {
    const s = raw.replace(/[\s().-]/g, "").replace(/^00/, "+");
    return /^\+[1-9]\d{7,14}$/.test(s) ? s : null;
}
const phone = zod_1.z
    .string()
    .max(40)
    .refine((s) => s.trim() === "" || normalizePhone(s) !== null, "Enter the phone number with its country code, for example +44 20 7946 0958.")
    .transform((s) => (s.trim() === "" ? "" : normalizePhone(s)));
const date = zod_1.z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a date.").refine((s) => !Number.isNaN(Date.parse(s)), "Choose a valid date.");
const typeSchema = zod_1.z.enum(Object.keys(exports.INSTITUTION_TYPES));
const roleSchema = zod_1.z.enum(exports.ROLE_KEYS);
const keyOf = (o) => zod_1.z.enum(Object.keys(o));
/** Draft: everything optional, so progress can be saved at any step. */
exports.applicationDraftSchema = zod_1.z
    .object({
    type: typeSchema,
    legalName: line(160, "Registered name"),
    name: line(120, "Display name"),
    website: url,
    officialEmail: email,
    officialPhone: phone,
    address: line(240, "Address"),
    city: line(80, "City"),
    state: line(80, "State or region"),
    country: line(80, "Country"),
    description: text(1000, "Description"),
    logoMediaId: schemas_1.idSchema.nullable(),
    repName: line(120, "Your name"),
    repPosition: line(120, "Your position"),
    repEmail: email,
    repPhone: phone,
    repAuthority: text(1000, "Your authority to represent the institution"),
})
    .partial();
/** What must be filled in before an application can be reviewed. */
exports.APPLICATION_REQUIRED = {
    legalName: "Registered name",
    name: "Display name",
    officialEmail: "Official email",
    officialPhone: "Official phone",
    address: "Address",
    city: "City",
    state: "State or region",
    country: "Country",
    description: "Description",
    repName: "Your name",
    repPosition: "Your position",
    repEmail: "Your work email",
    repAuthority: "Your authority to represent the institution",
};
exports.submitSchema = zod_1.z.object({ acknowledged: zod_1.z.literal(true, { message: "Confirm the statements to submit." }), notDuplicate: zod_1.z.boolean().default(false) });
exports.reviewNoteSchema = zod_1.z.object({ note: text(2000, "A reason", 1) });
exports.optionalNoteSchema = zod_1.z.object({ note: text(2000, "Note").default("") });
exports.approveApplicationSchema = zod_1.z.object({ note: text(2000, "A reason", 1), replaceOwners: zod_1.z.boolean().default(false) });
exports.institutionProfileSchema = zod_1.z
    .object({
    description: text(1000, "Description"),
    website: url,
    publicEmail: email,
    publicPhone: phone,
    programsOffered: zod_1.z.array(line(80, "Program", 1)).max(40),
    logoMediaId: schemas_1.idSchema.nullable(),
    coverMediaId: schemas_1.idSchema.nullable(),
    acceptsStaffRequests: zod_1.z.boolean(),
    acceptsEnrollmentClaims: zod_1.z.boolean(),
})
    .partial();
exports.membershipRequestSchema = zod_1.z.object({
    professionalName: line(120, "Professional name", 1),
    title: line(120, "Position", 1),
    subjects: zod_1.z.array(line(60, "Subject", 1)).max(20).default([]),
    qualifications: text(1000, "Qualifications").default(""),
    experience: text(1000, "Experience").default(""),
    message: text(1000, "Message").default(""),
});
exports.inviteMemberSchema = zod_1.z.object({
    handle: zod_1.z.string().min(1).max(31).transform((s) => s.trim().replace(/^@/, "")),
    title: line(120, "Position", 1),
    roles: zod_1.z.array(roleSchema).max(10).default([]),
    expiresOn: date.nullable().default(null),
});
exports.reviewMemberSchema = zod_1.z.object({ approve: zod_1.z.boolean(), roles: zod_1.z.array(roleSchema).max(10).default([]), note: text(1000, "Note").default("") });
exports.memberRolesSchema = zod_1.z.object({ roles: zod_1.z.array(roleSchema).max(10) });
exports.memberStatusSchema = zod_1.z.object({ action: zod_1.z.enum(["suspend", "reinstate", "revoke"]), note: text(1000, "Note").default("") });
exports.STRUCTURE_KINDS = ["years", "terms", "departments", "programs", "subjects"];
exports.structureSchemas = {
    years: zod_1.z.object({ name: line(60, "Name", 1), startsOn: date, endsOn: date, isCurrent: zod_1.z.boolean().default(false) }),
    terms: zod_1.z.object({ name: line(60, "Name", 1), yearId: schemas_1.idSchema, startsOn: date, endsOn: date }),
    departments: zod_1.z.object({ name: line(100, "Name", 1) }),
    programs: zod_1.z.object({ name: line(100, "Name", 1), departmentId: schemas_1.idSchema.nullable().default(null) }),
    subjects: zod_1.z.object({ name: line(100, "Name", 1), code: line(20, "Code").default(""), departmentId: schemas_1.idSchema.nullable().default(null) }),
};
exports.createClassSchema = zod_1.z.object({ yearId: schemas_1.idSchema, grade: line(60, "Grade or program year", 1), section: line(30, "Section", 1), programId: schemas_1.idSchema.nullable().default(null) });
exports.updateClassSchema = zod_1.z.object({ grade: line(60, "Grade or program year", 1), section: line(30, "Section", 1), status: zod_1.z.enum(["DRAFT", "ACTIVE", "ARCHIVED"]) }).partial();
exports.assignTeacherSchema = zod_1.z
    .object({ membershipId: schemas_1.idSchema, kind: zod_1.z.enum(["CLASS_TEACHER", "SUBJECT_TEACHER"]), subjectId: schemas_1.idSchema.nullable().default(null) })
    .refine((a) => (a.kind === "SUBJECT_TEACHER") === !!a.subjectId, "Choose a subject for subject teachers.");
exports.studentSchema = zod_1.z.object({
    admissionNo: line(40, "Admission number", 1),
    fullName: line(120, "Full name", 1),
    rollNumber: line(20, "Roll number").default(""),
    birthDate: date.nullable().default(null),
    classId: schemas_1.idSchema.nullable().default(null),
});
exports.importStudentsSchema = zod_1.z.object({ classId: schemas_1.idSchema, rows: zod_1.z.array(exports.studentSchema.omit({ classId: true })).min(1).max(500, "Import up to 500 students at a time.") });
exports.moveStudentSchema = zod_1.z.object({ classId: schemas_1.idSchema, rollNumber: line(20, "Roll number").default("") });
exports.enrollmentClaimSchema = zod_1.z.object({
    fullName: line(120, "Full name", 1),
    classId: schemas_1.idSchema.nullable().default(null),
    admissionNo: line(40, "Admission number").default(""),
    rollNumber: line(20, "Roll number").default(""),
    code: zod_1.z.string().max(40).default(""),
    note: text(1000, "Note").default(""),
});
exports.decideClaimSchema = zod_1.z.object({
    action: zod_1.z.enum(["approve", "reject", "request_info", "escalate", "duplicate", "flag"]),
    studentId: schemas_1.idSchema.nullable().default(null),
    method: keyOf(exports.ENROLLMENT_METHODS).nullable().default(null),
    message: text(1000, "Message").default(""),
});
exports.guardianDetailsSchema = zod_1.z
    .object({ guardianName: line(120, "Guardian's name", 1), relationship: line(60, "Relationship", 1), phone: phone.default(""), email: email.default("") })
    .refine((g) => !!g.phone || !!g.email, "Add a phone number or email address for the guardian.");
exports.acceptGuardianSchema = zod_1.z.object({
    code: zod_1.z.string().min(4).max(40),
    relationship: line(60, "Relationship", 1),
    consent: zod_1.z.literal(true, { message: "Your consent is needed to link accounts." }),
});
exports.decideGuardianSchema = zod_1.z.object({
    action: zod_1.z.enum(["approve", "reject"]),
    relationshipMethod: keyOf(exports.RELATIONSHIP_METHODS).nullable().default(null),
    /** Staff called the number (or wrote to the address) on the official record and reached this guardian. */
    contactConfirmed: zod_1.z.boolean().default(false),
    scopes: zod_1.z.array(keyOf(exports.GUARDIAN_SCOPES)).default([]),
    message: text(1000, "Message").default(""),
});
exports.announcementSchema = zod_1.z
    .object({ audience: zod_1.z.enum(["PUBLIC", "STAFF", "MEMBERS", "CLASS"]), classId: schemas_1.idSchema.nullable().default(null), title: line(140, "Title", 1), body: text(4000, "Message", 1) })
    .refine((a) => (a.audience === "CLASS") === !!a.classId, "Choose a class for class announcements.");
exports.resourceSchema = zod_1.z.object({ title: line(140, "Title", 1), description: text(1000, "Description").default(""), url: url.default(""), subjectId: schemas_1.idSchema.nullable().default(null) });
/** One-time codes are typed by people: ignore case, spaces and dashes. */
const normalizeCode = (s) => s.toUpperCase().replace(/[^A-Z0-9]/g, "");
exports.normalizeCode = normalizeCode;
/** 18 or older on `now`. Unknown birth dates are treated as adult, so access is never assumed. */
function isAdult(birthDate, now = new Date()) {
    if (!birthDate)
        return true;
    const eighteenth = new Date(birthDate);
    eighteenth.setUTCFullYear(eighteenth.getUTCFullYear() + 18);
    return eighteenth <= now;
}
/**
 * Whether the student's side allows a guardian link. Minors don't decide; adults must have agreed
 * as adults, so consent given before turning 18 doesn't carry over.
 */
function studentAllowsGuardian(birthDate, studentConsentAt, now = new Date()) {
    return !isAdult(birthDate, now) || (!!studentConsentAt && isAdult(birthDate, studentConsentAt));
}
//# sourceMappingURL=institutions.js.map