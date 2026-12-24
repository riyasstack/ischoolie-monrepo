/**
 * Institution ecosystem vocabulary shared by the API and the UI: permissions, role templates,
 * labels and validation. Deciding who may do what happens only on the server
 * (src/server/institutions/access.ts); the UI uses these to hide what wouldn't work.
 */
import { z } from "zod";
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
export declare const rolesWith: (perm: Permission) => ("OWNER" | "PRINCIPAL" | "ACADEMIC_DIRECTOR" | "DEPARTMENT_HEAD" | "REGISTRAR" | "ADMISSIONS_OFFICER" | "WELFARE_OFFICER" | "CLASS_TEACHER" | "SUBJECT_TEACHER" | "EXAM_OFFICER" | "ATTENDANCE_COORDINATOR" | "TIMETABLE_COORDINATOR" | "FINANCE_OFFICER" | "ACCOUNTS_CLERK" | "LIBRARIAN" | "TRANSPORT_COORDINATOR" | "HOSTEL_ADMIN" | "SUPPORT_STAFF")[];
export declare const INSTITUTION_TYPES: {
    readonly SCHOOL: "School";
    readonly COLLEGE: "College";
    readonly UNIVERSITY: "University";
    readonly COACHING: "Coaching institute";
    readonly TRAINING: "Training organization";
    readonly OTHER: "Educational organization";
};
export type InstitutionTypeKey = keyof typeof INSTITUTION_TYPES;
export declare const BADGE_MEANING = "iSchoolie has verified this institution's identity and authorized representation.";
export declare const ENROLLMENT_METHODS: {
    readonly in_person: "Checked in person with the student";
    readonly registrar_record: "Confirmed against the registrar's identity records";
    readonly official_contact: "Confirmed through the contact on the official record";
};
export declare const RELATIONSHIP_METHODS: {
    readonly admission_record: "Named as guardian on the admission record";
    readonly legal_document: "Reviewed a legal or guardianship document";
    readonly in_person: "Confirmed in person with the family";
};
export declare const GUARDIAN_SCOPES: {
    readonly CLASS: "Class and teachers";
    readonly ANNOUNCEMENTS: "Announcements";
    readonly RESOURCES: "Learning resources";
};
export type GuardianScope = keyof typeof GUARDIAN_SCOPES;
export declare const EVIDENCE_KINDS: {
    readonly registration: "Registration or recognition document";
    readonly letter: "Official institutional letter";
    readonly authorization: "Proof the representative is authorized";
    readonly other: "Other evidence";
};
export declare const CONSENT_VERSION = "2026-12";
/** E.164, or null. The country code is required: guessing one could reach a stranger. */
export declare function normalizePhone(raw: string): string | null;
/** Draft: everything optional, so progress can be saved at any step. */
export declare const applicationDraftSchema: z.ZodObject<{
    type: z.ZodOptional<z.ZodEnum<{
        SCHOOL: "SCHOOL";
        COLLEGE: "COLLEGE";
        UNIVERSITY: "UNIVERSITY";
        COACHING: "COACHING";
        TRAINING: "TRAINING";
        OTHER: "OTHER";
    }>>;
    legalName: z.ZodOptional<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>>;
    name: z.ZodOptional<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>>;
    website: z.ZodOptional<z.ZodPipe<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>, z.ZodTransform<string, string>>>;
    officialEmail: z.ZodOptional<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>>;
    officialPhone: z.ZodOptional<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>>;
    address: z.ZodOptional<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>>;
    city: z.ZodOptional<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>>;
    state: z.ZodOptional<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>>;
    country: z.ZodOptional<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>>;
    description: z.ZodOptional<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>>;
    logoMediaId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    repName: z.ZodOptional<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>>;
    repPosition: z.ZodOptional<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>>;
    repEmail: z.ZodOptional<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>>;
    repPhone: z.ZodOptional<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>>;
    repAuthority: z.ZodOptional<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>>;
}, z.core.$strip>;
/** What must be filled in before an application can be reviewed. */
export declare const APPLICATION_REQUIRED: {
    readonly legalName: "Registered name";
    readonly name: "Display name";
    readonly officialEmail: "Official email";
    readonly officialPhone: "Official phone";
    readonly address: "Address";
    readonly city: "City";
    readonly state: "State or region";
    readonly country: "Country";
    readonly description: "Description";
    readonly repName: "Your name";
    readonly repPosition: "Your position";
    readonly repEmail: "Your work email";
    readonly repAuthority: "Your authority to represent the institution";
};
export declare const submitSchema: z.ZodObject<{
    acknowledged: z.ZodLiteral<true>;
    notDuplicate: z.ZodDefault<z.ZodBoolean>;
}, z.core.$strip>;
export declare const reviewNoteSchema: z.ZodObject<{
    note: z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>;
}, z.core.$strip>;
export declare const optionalNoteSchema: z.ZodObject<{
    note: z.ZodDefault<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>>;
}, z.core.$strip>;
export declare const approveApplicationSchema: z.ZodObject<{
    note: z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>;
    replaceOwners: z.ZodDefault<z.ZodBoolean>;
}, z.core.$strip>;
export declare const institutionProfileSchema: z.ZodObject<{
    description: z.ZodOptional<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>>;
    website: z.ZodOptional<z.ZodPipe<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>, z.ZodTransform<string, string>>>;
    publicEmail: z.ZodOptional<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>>;
    publicPhone: z.ZodOptional<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>>;
    programsOffered: z.ZodOptional<z.ZodArray<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>>>;
    logoMediaId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    coverMediaId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    acceptsStaffRequests: z.ZodOptional<z.ZodBoolean>;
    acceptsEnrollmentClaims: z.ZodOptional<z.ZodBoolean>;
}, z.core.$strip>;
export declare const membershipRequestSchema: z.ZodObject<{
    professionalName: z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>;
    title: z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>;
    subjects: z.ZodDefault<z.ZodArray<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>>>;
    qualifications: z.ZodDefault<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>>;
    experience: z.ZodDefault<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>>;
    message: z.ZodDefault<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>>;
}, z.core.$strip>;
export declare const inviteMemberSchema: z.ZodObject<{
    handle: z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>;
    title: z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>;
    roles: z.ZodDefault<z.ZodArray<z.ZodEnum<{
        OWNER: "OWNER";
        PRINCIPAL: "PRINCIPAL";
        ACADEMIC_DIRECTOR: "ACADEMIC_DIRECTOR";
        DEPARTMENT_HEAD: "DEPARTMENT_HEAD";
        REGISTRAR: "REGISTRAR";
        ADMISSIONS_OFFICER: "ADMISSIONS_OFFICER";
        WELFARE_OFFICER: "WELFARE_OFFICER";
        CLASS_TEACHER: "CLASS_TEACHER";
        SUBJECT_TEACHER: "SUBJECT_TEACHER";
        EXAM_OFFICER: "EXAM_OFFICER";
        ATTENDANCE_COORDINATOR: "ATTENDANCE_COORDINATOR";
        TIMETABLE_COORDINATOR: "TIMETABLE_COORDINATOR";
        FINANCE_OFFICER: "FINANCE_OFFICER";
        ACCOUNTS_CLERK: "ACCOUNTS_CLERK";
        LIBRARIAN: "LIBRARIAN";
        TRANSPORT_COORDINATOR: "TRANSPORT_COORDINATOR";
        HOSTEL_ADMIN: "HOSTEL_ADMIN";
        SUPPORT_STAFF: "SUPPORT_STAFF";
    }>>>;
    expiresOn: z.ZodDefault<z.ZodNullable<z.ZodString>>;
}, z.core.$strip>;
export declare const reviewMemberSchema: z.ZodObject<{
    approve: z.ZodBoolean;
    roles: z.ZodDefault<z.ZodArray<z.ZodEnum<{
        OWNER: "OWNER";
        PRINCIPAL: "PRINCIPAL";
        ACADEMIC_DIRECTOR: "ACADEMIC_DIRECTOR";
        DEPARTMENT_HEAD: "DEPARTMENT_HEAD";
        REGISTRAR: "REGISTRAR";
        ADMISSIONS_OFFICER: "ADMISSIONS_OFFICER";
        WELFARE_OFFICER: "WELFARE_OFFICER";
        CLASS_TEACHER: "CLASS_TEACHER";
        SUBJECT_TEACHER: "SUBJECT_TEACHER";
        EXAM_OFFICER: "EXAM_OFFICER";
        ATTENDANCE_COORDINATOR: "ATTENDANCE_COORDINATOR";
        TIMETABLE_COORDINATOR: "TIMETABLE_COORDINATOR";
        FINANCE_OFFICER: "FINANCE_OFFICER";
        ACCOUNTS_CLERK: "ACCOUNTS_CLERK";
        LIBRARIAN: "LIBRARIAN";
        TRANSPORT_COORDINATOR: "TRANSPORT_COORDINATOR";
        HOSTEL_ADMIN: "HOSTEL_ADMIN";
        SUPPORT_STAFF: "SUPPORT_STAFF";
    }>>>;
    note: z.ZodDefault<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>>;
}, z.core.$strip>;
export declare const memberRolesSchema: z.ZodObject<{
    roles: z.ZodArray<z.ZodEnum<{
        OWNER: "OWNER";
        PRINCIPAL: "PRINCIPAL";
        ACADEMIC_DIRECTOR: "ACADEMIC_DIRECTOR";
        DEPARTMENT_HEAD: "DEPARTMENT_HEAD";
        REGISTRAR: "REGISTRAR";
        ADMISSIONS_OFFICER: "ADMISSIONS_OFFICER";
        WELFARE_OFFICER: "WELFARE_OFFICER";
        CLASS_TEACHER: "CLASS_TEACHER";
        SUBJECT_TEACHER: "SUBJECT_TEACHER";
        EXAM_OFFICER: "EXAM_OFFICER";
        ATTENDANCE_COORDINATOR: "ATTENDANCE_COORDINATOR";
        TIMETABLE_COORDINATOR: "TIMETABLE_COORDINATOR";
        FINANCE_OFFICER: "FINANCE_OFFICER";
        ACCOUNTS_CLERK: "ACCOUNTS_CLERK";
        LIBRARIAN: "LIBRARIAN";
        TRANSPORT_COORDINATOR: "TRANSPORT_COORDINATOR";
        HOSTEL_ADMIN: "HOSTEL_ADMIN";
        SUPPORT_STAFF: "SUPPORT_STAFF";
    }>>;
}, z.core.$strip>;
export declare const memberStatusSchema: z.ZodObject<{
    action: z.ZodEnum<{
        suspend: "suspend";
        reinstate: "reinstate";
        revoke: "revoke";
    }>;
    note: z.ZodDefault<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>>;
}, z.core.$strip>;
export declare const STRUCTURE_KINDS: readonly ["years", "terms", "departments", "programs", "subjects"];
export type StructureKind = (typeof STRUCTURE_KINDS)[number];
export declare const structureSchemas: {
    years: z.ZodObject<{
        name: z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>;
        startsOn: z.ZodString;
        endsOn: z.ZodString;
        isCurrent: z.ZodDefault<z.ZodBoolean>;
    }, z.core.$strip>;
    terms: z.ZodObject<{
        name: z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>;
        yearId: z.ZodString;
        startsOn: z.ZodString;
        endsOn: z.ZodString;
    }, z.core.$strip>;
    departments: z.ZodObject<{
        name: z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>;
    }, z.core.$strip>;
    programs: z.ZodObject<{
        name: z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>;
        departmentId: z.ZodDefault<z.ZodNullable<z.ZodString>>;
    }, z.core.$strip>;
    subjects: z.ZodObject<{
        name: z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>;
        code: z.ZodDefault<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>>;
        departmentId: z.ZodDefault<z.ZodNullable<z.ZodString>>;
    }, z.core.$strip>;
};
export declare const createClassSchema: z.ZodObject<{
    yearId: z.ZodString;
    grade: z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>;
    section: z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>;
    programId: z.ZodDefault<z.ZodNullable<z.ZodString>>;
}, z.core.$strip>;
export declare const updateClassSchema: z.ZodObject<{
    grade: z.ZodOptional<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>>;
    section: z.ZodOptional<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>>;
    status: z.ZodOptional<z.ZodEnum<{
        DRAFT: "DRAFT";
        ACTIVE: "ACTIVE";
        ARCHIVED: "ARCHIVED";
    }>>;
}, z.core.$strip>;
export declare const assignTeacherSchema: z.ZodObject<{
    membershipId: z.ZodString;
    kind: z.ZodEnum<{
        CLASS_TEACHER: "CLASS_TEACHER";
        SUBJECT_TEACHER: "SUBJECT_TEACHER";
    }>;
    subjectId: z.ZodDefault<z.ZodNullable<z.ZodString>>;
}, z.core.$strip>;
export declare const studentSchema: z.ZodObject<{
    admissionNo: z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>;
    fullName: z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>;
    rollNumber: z.ZodDefault<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>>;
    birthDate: z.ZodDefault<z.ZodNullable<z.ZodString>>;
    classId: z.ZodDefault<z.ZodNullable<z.ZodString>>;
}, z.core.$strip>;
export declare const importStudentsSchema: z.ZodObject<{
    classId: z.ZodString;
    rows: z.ZodArray<z.ZodObject<{
        admissionNo: z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>;
        fullName: z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>;
        rollNumber: z.ZodDefault<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>>;
        birthDate: z.ZodDefault<z.ZodNullable<z.ZodString>>;
    }, z.core.$strip>>;
}, z.core.$strip>;
export declare const moveStudentSchema: z.ZodObject<{
    classId: z.ZodString;
    rollNumber: z.ZodDefault<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>>;
}, z.core.$strip>;
export declare const enrollmentClaimSchema: z.ZodObject<{
    fullName: z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>;
    classId: z.ZodDefault<z.ZodNullable<z.ZodString>>;
    admissionNo: z.ZodDefault<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>>;
    rollNumber: z.ZodDefault<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>>;
    code: z.ZodDefault<z.ZodString>;
    note: z.ZodDefault<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>>;
}, z.core.$strip>;
export declare const decideClaimSchema: z.ZodObject<{
    action: z.ZodEnum<{
        approve: "approve";
        reject: "reject";
        request_info: "request_info";
        escalate: "escalate";
        duplicate: "duplicate";
        flag: "flag";
    }>;
    studentId: z.ZodDefault<z.ZodNullable<z.ZodString>>;
    method: z.ZodDefault<z.ZodNullable<z.ZodEnum<{
        [x: string]: string;
    }>>>;
    message: z.ZodDefault<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>>;
}, z.core.$strip>;
export declare const guardianDetailsSchema: z.ZodObject<{
    guardianName: z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>;
    relationship: z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>;
    phone: z.ZodDefault<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>>;
    email: z.ZodDefault<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>>;
}, z.core.$strip>;
export declare const acceptGuardianSchema: z.ZodObject<{
    code: z.ZodString;
    relationship: z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>;
    consent: z.ZodLiteral<true>;
}, z.core.$strip>;
export declare const decideGuardianSchema: z.ZodObject<{
    action: z.ZodEnum<{
        approve: "approve";
        reject: "reject";
    }>;
    relationshipMethod: z.ZodDefault<z.ZodNullable<z.ZodEnum<{
        [x: string]: string;
    }>>>;
    contactConfirmed: z.ZodDefault<z.ZodBoolean>;
    scopes: z.ZodDefault<z.ZodArray<z.ZodEnum<{
        [x: string]: string;
    }>>>;
    message: z.ZodDefault<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>>;
}, z.core.$strip>;
export declare const announcementSchema: z.ZodObject<{
    audience: z.ZodEnum<{
        PUBLIC: "PUBLIC";
        STAFF: "STAFF";
        MEMBERS: "MEMBERS";
        CLASS: "CLASS";
    }>;
    classId: z.ZodDefault<z.ZodNullable<z.ZodString>>;
    title: z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>;
    body: z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>;
}, z.core.$strip>;
export declare const resourceSchema: z.ZodObject<{
    title: z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>;
    description: z.ZodDefault<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>>;
    url: z.ZodDefault<z.ZodPipe<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>, z.ZodTransform<string, string>>>;
    subjectId: z.ZodDefault<z.ZodNullable<z.ZodString>>;
}, z.core.$strip>;
/** One-time codes are typed by people: ignore case, spaces and dashes. */
export declare const normalizeCode: (s: string) => string;
/** 18 or older on `now`. Unknown birth dates are treated as adult, so access is never assumed. */
export declare function isAdult(birthDate: Date | null, now?: Date): boolean;
/**
 * Whether the student's side allows a guardian link. Minors don't decide; adults must have agreed
 * as adults, so consent given before turning 18 doesn't carry over.
 */
export declare function studentAllowsGuardian(birthDate: Date | null, studentConsentAt: Date | null, now?: Date): boolean;
