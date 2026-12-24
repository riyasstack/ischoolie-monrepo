"use strict";
/**
 * Institution permissions and role templates, copied unchanged from web/src/lib/institutions.ts
 * (api/test/roles.test.ts checks the copy, and that the database's rls.role_permissions() agrees).
 * Teachers get no institution-wide permissions: they act through the classes they are assigned to.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.GUARDIAN_SCOPES = exports.rolesWith = exports.permissionsOf = exports.ROLE_KEYS = exports.ROLE_TEMPLATES = exports.PERMISSIONS = void 0;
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
exports.GUARDIAN_SCOPES = {
    CLASS: "Class and teachers",
    ANNOUNCEMENTS: "Announcements",
    RESOURCES: "Learning resources",
};
//# sourceMappingURL=roles.js.map