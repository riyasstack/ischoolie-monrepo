/**
 * Institution permissions and role templates, copied unchanged from web/src/lib/institutions.ts
 * (api/test/roles.test.ts checks the copy, and that the database's rls.role_permissions() agrees).
 * Teachers get no institution-wide permissions: they act through the classes they are assigned to.
 */
export declare const PERMISSIONS: readonly ["institution.profile.update", "institution.members.read", "institution.members.invite", "institution.members.approve", "institution.members.revoke", "institution.roles.manage", "institution.structure.manage", "institution.classes.read", "institution.classes.create", "institution.classes.update", "institution.classes.assign_teacher", "institution.students.read", "institution.students.manage", "institution.students.verify_enrollment", "institution.guardians.review", "institution.announcements.publish", "institution.audit.read"];
export type Permission = (typeof PERMISSIONS)[number];
/**
 * Institution-wide permissions per role. Teachers get none here: what they can do comes from
 * the classes they are assigned to. Roles for modules that don't exist yet carry no access.
 */
export declare const ROLE_TEMPLATES: {
    OWNER: {
        label: string;
        permissions: ("institution.profile.update" | "institution.members.read" | "institution.members.invite" | "institution.members.approve" | "institution.members.revoke" | "institution.roles.manage" | "institution.structure.manage" | "institution.classes.read" | "institution.classes.create" | "institution.classes.update" | "institution.classes.assign_teacher" | "institution.students.read" | "institution.students.manage" | "institution.students.verify_enrollment" | "institution.guardians.review" | "institution.announcements.publish" | "institution.audit.read")[];
    };
    PRINCIPAL: {
        label: string;
        permissions: ("institution.profile.update" | "institution.members.read" | "institution.members.invite" | "institution.members.approve" | "institution.members.revoke" | "institution.structure.manage" | "institution.classes.read" | "institution.classes.create" | "institution.classes.update" | "institution.classes.assign_teacher" | "institution.students.read" | "institution.students.manage" | "institution.students.verify_enrollment" | "institution.guardians.review" | "institution.announcements.publish" | "institution.audit.read")[];
    };
    ACADEMIC_DIRECTOR: {
        label: string;
        permissions: ("institution.profile.update" | "institution.members.read" | "institution.members.invite" | "institution.members.approve" | "institution.members.revoke" | "institution.roles.manage" | "institution.structure.manage" | "institution.classes.read" | "institution.classes.create" | "institution.classes.update" | "institution.classes.assign_teacher" | "institution.students.read" | "institution.students.manage" | "institution.students.verify_enrollment" | "institution.guardians.review" | "institution.announcements.publish" | "institution.audit.read")[];
    };
    DEPARTMENT_HEAD: {
        label: string;
        permissions: ("institution.profile.update" | "institution.members.read" | "institution.members.invite" | "institution.members.approve" | "institution.members.revoke" | "institution.roles.manage" | "institution.structure.manage" | "institution.classes.read" | "institution.classes.create" | "institution.classes.update" | "institution.classes.assign_teacher" | "institution.students.read" | "institution.students.manage" | "institution.students.verify_enrollment" | "institution.guardians.review" | "institution.announcements.publish" | "institution.audit.read")[];
    };
    REGISTRAR: {
        label: string;
        permissions: ("institution.profile.update" | "institution.members.read" | "institution.members.invite" | "institution.members.approve" | "institution.members.revoke" | "institution.roles.manage" | "institution.structure.manage" | "institution.classes.read" | "institution.classes.create" | "institution.classes.update" | "institution.classes.assign_teacher" | "institution.students.read" | "institution.students.manage" | "institution.students.verify_enrollment" | "institution.guardians.review" | "institution.announcements.publish" | "institution.audit.read")[];
    };
    ADMISSIONS_OFFICER: {
        label: string;
        permissions: ("institution.profile.update" | "institution.members.read" | "institution.members.invite" | "institution.members.approve" | "institution.members.revoke" | "institution.roles.manage" | "institution.structure.manage" | "institution.classes.read" | "institution.classes.create" | "institution.classes.update" | "institution.classes.assign_teacher" | "institution.students.read" | "institution.students.manage" | "institution.students.verify_enrollment" | "institution.guardians.review" | "institution.announcements.publish" | "institution.audit.read")[];
    };
    WELFARE_OFFICER: {
        label: string;
        permissions: ("institution.profile.update" | "institution.members.read" | "institution.members.invite" | "institution.members.approve" | "institution.members.revoke" | "institution.roles.manage" | "institution.structure.manage" | "institution.classes.read" | "institution.classes.create" | "institution.classes.update" | "institution.classes.assign_teacher" | "institution.students.read" | "institution.students.manage" | "institution.students.verify_enrollment" | "institution.guardians.review" | "institution.announcements.publish" | "institution.audit.read")[];
    };
    CLASS_TEACHER: {
        label: string;
        permissions: Permission[];
    };
    SUBJECT_TEACHER: {
        label: string;
        permissions: Permission[];
    };
    EXAM_OFFICER: {
        label: string;
        permissions: Permission[];
    };
    ATTENDANCE_COORDINATOR: {
        label: string;
        permissions: Permission[];
    };
    TIMETABLE_COORDINATOR: {
        label: string;
        permissions: Permission[];
    };
    FINANCE_OFFICER: {
        label: string;
        permissions: Permission[];
    };
    ACCOUNTS_CLERK: {
        label: string;
        permissions: Permission[];
    };
    LIBRARIAN: {
        label: string;
        permissions: Permission[];
    };
    TRANSPORT_COORDINATOR: {
        label: string;
        permissions: Permission[];
    };
    HOSTEL_ADMIN: {
        label: string;
        permissions: Permission[];
    };
    SUPPORT_STAFF: {
        label: string;
        permissions: Permission[];
    };
};
export type RoleKey = keyof typeof ROLE_TEMPLATES;
export declare const ROLE_KEYS: RoleKey[];
export declare const permissionsOf: (roles: readonly string[]) => Set<"institution.profile.update" | "institution.members.read" | "institution.members.invite" | "institution.members.approve" | "institution.members.revoke" | "institution.roles.manage" | "institution.structure.manage" | "institution.classes.read" | "institution.classes.create" | "institution.classes.update" | "institution.classes.assign_teacher" | "institution.students.read" | "institution.students.manage" | "institution.students.verify_enrollment" | "institution.guardians.review" | "institution.announcements.publish" | "institution.audit.read">;
export declare const rolesWith: (perm: Permission) => ("CLASS_TEACHER" | "SUBJECT_TEACHER" | "OWNER" | "PRINCIPAL" | "ACADEMIC_DIRECTOR" | "DEPARTMENT_HEAD" | "REGISTRAR" | "ADMISSIONS_OFFICER" | "WELFARE_OFFICER" | "EXAM_OFFICER" | "ATTENDANCE_COORDINATOR" | "TIMETABLE_COORDINATOR" | "FINANCE_OFFICER" | "ACCOUNTS_CLERK" | "LIBRARIAN" | "TRANSPORT_COORDINATOR" | "HOSTEL_ADMIN" | "SUPPORT_STAFF")[];
export declare const GUARDIAN_SCOPES: {
    readonly CLASS: "Class and teachers";
    readonly ANNOUNCEMENTS: "Announcements";
    readonly RESOURCES: "Learning resources";
};
export type GuardianScope = keyof typeof GUARDIAN_SCOPES;
