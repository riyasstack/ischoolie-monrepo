/** Institution profile, staff membership and role grants. Ported from web/src/server/institutions/members.ts. */
import type { z } from "zod";
import type { Scope } from "../social/scope";
import { type RoleKey } from "@ischoolie/shared/institutions";
import type { institutionProfileSchema, inviteMemberSchema, membershipRequestSchema } from "@ischoolie/shared/institutions";
/** Institution images (logo, cover) must be the person's own uploads for that purpose. */
export declare function assertOwnImage(s: Scope, ids: (string | null | undefined)[]): Promise<void>;
export declare function workspaceInfo(s: Scope, institutionId: string): Promise<{
    id: string;
    slug: string;
    name: string;
    type: "SCHOOL" | "COLLEGE" | "UNIVERSITY" | "COACHING" | "TRAINING" | "OTHER";
    status: "REVOKED" | "VERIFIED" | "SUSPENDED";
    legalName: string;
    city: string;
    state: string;
    country: string;
    logoUrl: string | null;
    coverUrl: string | null;
    profile: {
        description: string;
        website: string;
        publicEmail: string;
        publicPhone: string;
        programsOffered: string[];
        acceptsStaffRequests: boolean;
        acceptsEnrollmentClaims: boolean;
    };
    official: {
        handle: string;
        mine: boolean;
    } | null;
    verifiedAt: string;
    years: {
        id: string;
        name: string;
        isCurrent: boolean;
    }[];
    membershipId: string;
    roles: string[];
    permissions: ("institution.profile.update" | "institution.members.read" | "institution.members.invite" | "institution.members.approve" | "institution.members.revoke" | "institution.roles.manage" | "institution.structure.manage" | "institution.classes.read" | "institution.classes.create" | "institution.classes.update" | "institution.classes.assign_teacher" | "institution.students.read" | "institution.students.manage" | "institution.students.verify_enrollment" | "institution.guardians.review" | "institution.announcements.publish" | "institution.audit.read")[];
    classTeacherOf: string[];
    teaches: number;
}>;
export declare function updateProfile(s: Scope, institutionId: string, data: z.infer<typeof institutionProfileSchema>): Promise<{
    id: string;
    slug: string;
    name: string;
    type: "SCHOOL" | "COLLEGE" | "UNIVERSITY" | "COACHING" | "TRAINING" | "OTHER";
    status: "REVOKED" | "VERIFIED" | "SUSPENDED";
    legalName: string;
    city: string;
    state: string;
    country: string;
    logoUrl: string | null;
    coverUrl: string | null;
    profile: {
        description: string;
        website: string;
        publicEmail: string;
        publicPhone: string;
        programsOffered: string[];
        acceptsStaffRequests: boolean;
        acceptsEnrollmentClaims: boolean;
    };
    official: {
        handle: string;
        mine: boolean;
    } | null;
    verifiedAt: string;
    years: {
        id: string;
        name: string;
        isCurrent: boolean;
    }[];
    membershipId: string;
    roles: string[];
    permissions: ("institution.profile.update" | "institution.members.read" | "institution.members.invite" | "institution.members.approve" | "institution.members.revoke" | "institution.roles.manage" | "institution.structure.manage" | "institution.classes.read" | "institution.classes.create" | "institution.classes.update" | "institution.classes.assign_teacher" | "institution.students.read" | "institution.students.manage" | "institution.students.verify_enrollment" | "institution.guardians.review" | "institution.announcements.publish" | "institution.audit.read")[];
    classTeacherOf: string[];
    teaches: number;
}>;
/**
 * The institution's official iSchoolie account: its posts appear on the institution page and it
 * carries the verified badge. People can only link the account they are signed in with.
 */
export declare function setOfficialAccount(s: Scope, institutionId: string, link: boolean): Promise<{
    id: string;
    slug: string;
    name: string;
    type: "SCHOOL" | "COLLEGE" | "UNIVERSITY" | "COACHING" | "TRAINING" | "OTHER";
    status: "REVOKED" | "VERIFIED" | "SUSPENDED";
    legalName: string;
    city: string;
    state: string;
    country: string;
    logoUrl: string | null;
    coverUrl: string | null;
    profile: {
        description: string;
        website: string;
        publicEmail: string;
        publicPhone: string;
        programsOffered: string[];
        acceptsStaffRequests: boolean;
        acceptsEnrollmentClaims: boolean;
    };
    official: {
        handle: string;
        mine: boolean;
    } | null;
    verifiedAt: string;
    years: {
        id: string;
        name: string;
        isCurrent: boolean;
    }[];
    membershipId: string;
    roles: string[];
    permissions: ("institution.profile.update" | "institution.members.read" | "institution.members.invite" | "institution.members.approve" | "institution.members.revoke" | "institution.roles.manage" | "institution.structure.manage" | "institution.classes.read" | "institution.classes.create" | "institution.classes.update" | "institution.classes.assign_teacher" | "institution.students.read" | "institution.students.manage" | "institution.students.verify_enrollment" | "institution.guardians.review" | "institution.announcements.publish" | "institution.audit.read")[];
    classTeacherOf: string[];
    teaches: number;
}>;
export declare function requestMembership(s: Scope, slug: string, data: z.infer<typeof membershipRequestSchema>): Promise<{
    status: string;
}>;
export declare function inviteMember(s: Scope, institutionId: string, d: z.infer<typeof inviteMemberSchema>): Promise<{
    id: string;
    user: import("@ischoolie/shared/types").UserDTO;
    status: "REJECTED" | "ACTIVE" | "REQUESTED" | "INVITED" | "REVOKED" | "SUSPENDED" | "DECLINED" | "LEFT" | "EXPIRED";
    title: string;
    professionalName: string;
    subjects: string[];
    application: {
        qualifications: string;
        experience: string;
        message: string;
        note: string;
    } | null;
    roles: ("CLASS_TEACHER" | "SUBJECT_TEACHER" | "OWNER" | "PRINCIPAL" | "ACADEMIC_DIRECTOR" | "DEPARTMENT_HEAD" | "REGISTRAR" | "ADMISSIONS_OFFICER" | "WELFARE_OFFICER" | "EXAM_OFFICER" | "ATTENDANCE_COORDINATOR" | "TIMETABLE_COORDINATOR" | "FINANCE_OFFICER" | "ACCOUNTS_CLERK" | "LIBRARIAN" | "TRANSPORT_COORDINATOR" | "HOSTEL_ADMIN" | "SUPPORT_STAFF")[];
    startedAt: string | null;
    expiresOn: string | null;
    isMe: boolean;
}[]>;
/** The person themself: accept or decline an invitation, cancel a request, or leave. */
export declare function respondMembership(s: Scope, membershipId: string, action: "accept" | "decline" | "cancel" | "leave"): Promise<{
    status: "ACTIVE" | "DECLINED" | "LEFT";
}>;
export declare function listMembers(s: Scope, institutionId: string): Promise<{
    id: string;
    user: import("@ischoolie/shared/types").UserDTO;
    status: "REJECTED" | "ACTIVE" | "REQUESTED" | "INVITED" | "REVOKED" | "SUSPENDED" | "DECLINED" | "LEFT" | "EXPIRED";
    title: string;
    professionalName: string;
    subjects: string[];
    application: {
        qualifications: string;
        experience: string;
        message: string;
        note: string;
    } | null;
    roles: ("CLASS_TEACHER" | "SUBJECT_TEACHER" | "OWNER" | "PRINCIPAL" | "ACADEMIC_DIRECTOR" | "DEPARTMENT_HEAD" | "REGISTRAR" | "ADMISSIONS_OFFICER" | "WELFARE_OFFICER" | "EXAM_OFFICER" | "ATTENDANCE_COORDINATOR" | "TIMETABLE_COORDINATOR" | "FINANCE_OFFICER" | "ACCOUNTS_CLERK" | "LIBRARIAN" | "TRANSPORT_COORDINATOR" | "HOSTEL_ADMIN" | "SUPPORT_STAFF")[];
    startedAt: string | null;
    expiresOn: string | null;
    isMe: boolean;
}[]>;
export declare function reviewMember(s: Scope, institutionId: string, membershipId: string, d: {
    approve: boolean;
    roles: RoleKey[];
    note: string;
}): Promise<{
    id: string;
    user: import("@ischoolie/shared/types").UserDTO;
    status: "REJECTED" | "ACTIVE" | "REQUESTED" | "INVITED" | "REVOKED" | "SUSPENDED" | "DECLINED" | "LEFT" | "EXPIRED";
    title: string;
    professionalName: string;
    subjects: string[];
    application: {
        qualifications: string;
        experience: string;
        message: string;
        note: string;
    } | null;
    roles: ("CLASS_TEACHER" | "SUBJECT_TEACHER" | "OWNER" | "PRINCIPAL" | "ACADEMIC_DIRECTOR" | "DEPARTMENT_HEAD" | "REGISTRAR" | "ADMISSIONS_OFFICER" | "WELFARE_OFFICER" | "EXAM_OFFICER" | "ATTENDANCE_COORDINATOR" | "TIMETABLE_COORDINATOR" | "FINANCE_OFFICER" | "ACCOUNTS_CLERK" | "LIBRARIAN" | "TRANSPORT_COORDINATOR" | "HOSTEL_ADMIN" | "SUPPORT_STAFF")[];
    startedAt: string | null;
    expiresOn: string | null;
    isMe: boolean;
}[]>;
export declare function setMemberRoles(s: Scope, institutionId: string, membershipId: string, roles: RoleKey[]): Promise<{
    id: string;
    user: import("@ischoolie/shared/types").UserDTO;
    status: "REJECTED" | "ACTIVE" | "REQUESTED" | "INVITED" | "REVOKED" | "SUSPENDED" | "DECLINED" | "LEFT" | "EXPIRED";
    title: string;
    professionalName: string;
    subjects: string[];
    application: {
        qualifications: string;
        experience: string;
        message: string;
        note: string;
    } | null;
    roles: ("CLASS_TEACHER" | "SUBJECT_TEACHER" | "OWNER" | "PRINCIPAL" | "ACADEMIC_DIRECTOR" | "DEPARTMENT_HEAD" | "REGISTRAR" | "ADMISSIONS_OFFICER" | "WELFARE_OFFICER" | "EXAM_OFFICER" | "ATTENDANCE_COORDINATOR" | "TIMETABLE_COORDINATOR" | "FINANCE_OFFICER" | "ACCOUNTS_CLERK" | "LIBRARIAN" | "TRANSPORT_COORDINATOR" | "HOSTEL_ADMIN" | "SUPPORT_STAFF")[];
    startedAt: string | null;
    expiresOn: string | null;
    isMe: boolean;
}[]>;
export declare function setMemberStatus(s: Scope, institutionId: string, membershipId: string, action: "suspend" | "reinstate" | "revoke", note: string): Promise<{
    id: string;
    user: import("@ischoolie/shared/types").UserDTO;
    status: "REJECTED" | "ACTIVE" | "REQUESTED" | "INVITED" | "REVOKED" | "SUSPENDED" | "DECLINED" | "LEFT" | "EXPIRED";
    title: string;
    professionalName: string;
    subjects: string[];
    application: {
        qualifications: string;
        experience: string;
        message: string;
        note: string;
    } | null;
    roles: ("CLASS_TEACHER" | "SUBJECT_TEACHER" | "OWNER" | "PRINCIPAL" | "ACADEMIC_DIRECTOR" | "DEPARTMENT_HEAD" | "REGISTRAR" | "ADMISSIONS_OFFICER" | "WELFARE_OFFICER" | "EXAM_OFFICER" | "ATTENDANCE_COORDINATOR" | "TIMETABLE_COORDINATOR" | "FINANCE_OFFICER" | "ACCOUNTS_CLERK" | "LIBRARIAN" | "TRANSPORT_COORDINATOR" | "HOSTEL_ADMIN" | "SUPPORT_STAFF")[];
    startedAt: string | null;
    expiresOn: string | null;
    isMe: boolean;
}[]>;
export declare function auditLog(s: Scope, institutionId: string, cursor?: string): Promise<{
    items: {
        id: string;
        action: string;
        summary: string;
        by: string;
        createdAt: string;
    }[];
    nextCursor: string | null;
}>;
