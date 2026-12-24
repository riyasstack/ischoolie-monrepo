import { type GuardianScope } from "@ischoolie/shared/institutions";
import type { Scope } from "../social/scope";
/** The signed-in student's own record in one institution (approved, current, institution verified). */
export declare function myStudentRecord(s: Scope, institutionId: string): Promise<{
    enrollments: {
        id: string;
        workspaceId: string;
        institutionId: string;
        studentId: string;
        classId: string;
        rollNumber: string;
        startedAt: Date;
        endedAt: Date | null;
        endReason: string | null;
    }[];
    id: string;
    status: "WITHDRAWN" | "ACTIVE" | "SUSPENDED";
    createdAt: Date;
    workspaceId: string;
    userId: string | null;
    updatedAt: Date;
    institutionId: string;
    admissionNo: string;
    fullName: string;
    birthDate: Date | null;
    linkedAt: Date | null;
    claimCodeHash: string | null;
    claimCodeExpiresAt: Date | null;
    institution: {
        id: string;
        type: "SCHOOL" | "COLLEGE" | "UNIVERSITY" | "COACHING" | "TRAINING" | "OTHER";
        name: string;
        status: "REVOKED" | "VERIFIED" | "SUSPENDED";
        createdAt: Date;
        workspaceId: string;
        website: string;
        updatedAt: Date;
        description: string;
        slug: string;
        coverMediaId: string | null;
        legalName: string;
        nameLower: string;
        publicEmail: string;
        publicPhone: string;
        city: string;
        state: string;
        country: string;
        programsOffered: string[] | null;
        logoMediaId: string | null;
        officialUserId: string | null;
        acceptsStaffRequests: boolean;
        acceptsEnrollmentClaims: boolean;
        verifiedAt: Date;
    };
}>;
/**
 * The signed-in guardian's link to one child, re-checked on every request: the link is active,
 * the student is current, the institution is verified and — once the student is an adult — the
 * student has agreed.
 */
export declare function myGuardianLink(s: Scope, linkId: string): Promise<{
    student: {
        enrollments: {
            id: string;
            workspaceId: string;
            institutionId: string;
            studentId: string;
            classId: string;
            rollNumber: string;
            startedAt: Date;
            endedAt: Date | null;
            endReason: string | null;
        }[];
        id: string;
        status: "WITHDRAWN" | "ACTIVE" | "SUSPENDED";
        createdAt: Date;
        workspaceId: string;
        userId: string | null;
        updatedAt: Date;
        institutionId: string;
        admissionNo: string;
        fullName: string;
        birthDate: Date | null;
        linkedAt: Date | null;
        claimCodeHash: string | null;
        claimCodeExpiresAt: Date | null;
    };
    id: string;
    status: "REJECTED" | "ACTIVE" | "REQUESTED" | "INVITED" | "PENDING_REVIEW" | "REVOKED";
    createdAt: Date;
    workspaceId: string;
    updatedAt: Date;
    email: string;
    reviewMessage: string;
    institutionId: string;
    studentId: string;
    guardianId: string | null;
    guardianName: string;
    relationship: string;
    phone: string;
    codeHash: string | null;
    codeExpiresAt: Date | null;
    requestedById: string;
    contactMethod: string | null;
    contactVerifiedAt: Date | null;
    relationshipMethod: string | null;
    guardianConsentAt: Date | null;
    studentConsentAt: Date | null;
    scopes: string[] | null;
    reviewedById: string | null;
    institution: {
        id: string;
        type: "SCHOOL" | "COLLEGE" | "UNIVERSITY" | "COACHING" | "TRAINING" | "OTHER";
        name: string;
        status: "REVOKED" | "VERIFIED" | "SUSPENDED";
        createdAt: Date;
        workspaceId: string;
        website: string;
        updatedAt: Date;
        description: string;
        slug: string;
        coverMediaId: string | null;
        legalName: string;
        nameLower: string;
        publicEmail: string;
        publicPhone: string;
        city: string;
        state: string;
        country: string;
        programsOffered: string[] | null;
        logoMediaId: string | null;
        officialUserId: string | null;
        acceptsStaffRequests: boolean;
        acceptsEnrollmentClaims: boolean;
        verifiedAt: Date;
    };
}>;
/** Staff, student or guardian access to one class's shared material. */
export declare function canReadClass(s: Scope, institutionId: string, classId: string, scope: GuardianScope): Promise<boolean>;
export declare const classLabel: (c: {
    grade: string;
    section: string;
}) => string;
export declare function classSummary(s: Scope, institutionId: string, classId: string): Promise<{
    id: string;
    label: string;
    grade: string;
    section: string;
    status: "DRAFT" | "ACTIVE" | "ARCHIVED";
    year: string;
    program: string | null;
    teachers: {
        id: string;
        membershipId: string;
        kind: "CLASS_TEACHER" | "SUBJECT_TEACHER";
        name: string;
        subject: string | null;
    }[];
}>;
export declare function announcementsFor(s: Scope, institutionId: string, opts: {
    classIds: string[];
    audiences: ("PUBLIC" | "STAFF" | "MEMBERS")[];
    take?: number;
}): Promise<{
    id: string;
    audience: "PUBLIC" | "STAFF" | "MEMBERS" | "CLASS";
    classId: string | null;
    className: string | null;
    title: string;
    body: string;
    author: string;
    createdAt: string;
}[]>;
export declare function resourcesFor(s: Scope, institutionId: string, classId: string): Promise<{
    id: string;
    title: string;
    description: string;
    url: string | null;
    subject: string | null;
    file: {
        id: string;
        name: string;
        bytes: number;
    };
    createdAt: string;
}[]>;
