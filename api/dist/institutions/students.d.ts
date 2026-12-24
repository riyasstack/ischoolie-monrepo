/**
 * The institution's student roster, and linking a student's own iSchoolie account to it. Ported
 * from web/src/server/institutions/students.ts.
 *
 * Knowing a roll or admission number never links anyone. A claim is approved only by authorized
 * staff, against a roster record no one else is linked to, with either a one-time code the
 * institution handed to that student or an identity check the reviewer names (and is recorded for).
 * A student's code is used up by rls.use_enrollment_code: the student never reads the roster.
 */
import type { z } from "zod";
import type { Scope } from "../social/scope";
import type { decideClaimSchema, enrollmentClaimSchema, importStudentsSchema, moveStudentSchema, studentSchema } from "@ischoolie/shared/institutions";
export declare function listStudents(s: Scope, institutionId: string, f: {
    q: string;
    classId?: string;
    cursor?: string;
}): Promise<{
    items: {
        id: string;
        fullName: string;
        status: "WITHDRAWN" | "ACTIVE" | "SUSPENDED";
        classId: string | null;
        className: string | null;
        rollNumber: string;
        record: {
            admissionNo: string;
            birthDate: string | null;
            account: import("@ischoolie/shared/types").UserDTO | null;
            codePending: boolean;
        } | null;
    }[];
    nextCursor: string | null;
}>;
export declare function createStudents(s: Scope, institutionId: string, rows: z.infer<typeof studentSchema>[]): Promise<{
    added: number;
}>;
export declare const importStudents: (s: Scope, institutionId: string, d: z.infer<typeof importStudentsSchema>) => Promise<{
    added: number;
}>;
/** Moves a student to another class; the old enrollment is kept as history and stops giving access. */
export declare function moveStudent(s: Scope, institutionId: string, studentId: string, d: z.infer<typeof moveStudentSchema>): Promise<{
    ok: boolean;
}>;
/** suspend / reactivate / withdraw the record, or unlink the student's account from it. */
export declare function setStudentStatus(s: Scope, institutionId: string, studentId: string, action: "suspend" | "reactivate" | "withdraw" | "unlink"): Promise<{
    ok: boolean;
}>;
/** A new one-time enrollment code (replacing any earlier one). Shown once; only its hash is kept. */
export declare function issueEnrollmentCode(s: Scope, institutionId: string, studentId: string): Promise<{
    code: string;
    expiresAt: string;
}>;
/** Class names a student can pick from. No teachers, no rosters. */
export declare function enrollmentOptions(s: Scope, slug: string): Promise<{
    name: string;
    classes: {
        id: string;
        label: string;
    }[];
}>;
export declare function createClaim(s: Scope, slug: string, d: z.infer<typeof enrollmentClaimSchema>): Promise<{
    status: string;
}>;
export declare function updateMyClaim(s: Scope, claimId: string, d: {
    action: "answer" | "cancel";
    note: string;
}): Promise<{
    ok: boolean;
}>;
/** The student's own class: teachers, announcements and resources. Never the roster. */
export declare function studentWorkspace(s: Scope, institutionId: string): Promise<{
    institution: {
        id: string;
        slug: string;
        name: string;
    };
    student: {
        fullName: string;
        admissionNo: string;
        rollNumber: string;
    };
    class: {
        id: string;
        label: string;
        year: string;
        program: string | null;
        teachers: {
            kind: "CLASS_TEACHER" | "SUBJECT_TEACHER";
            name: string;
            subject: string | null;
        }[];
    } | null;
    announcements: {
        id: string;
        audience: "PUBLIC" | "STAFF" | "MEMBERS" | "CLASS";
        classId: string | null;
        className: string | null;
        title: string;
        body: string;
        author: string;
        createdAt: string;
    }[];
    resources: {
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
    }[];
    guardians: {
        id: string;
        name: string;
        relationship: string;
        status: "REJECTED" | "ACTIVE" | "REQUESTED" | "INVITED" | "PENDING_REVIEW" | "REVOKED";
        consented: boolean;
    }[];
}>;
export declare function listClaims(s: Scope, institutionId: string, f: {
    classId?: string;
    closed?: boolean;
}): Promise<{
    id: string;
    status: "APPROVED" | "REJECTED" | "PENDING" | "NEEDS_INFO" | "DUPLICATE" | "CANCELED";
    user: import("@ischoolie/shared/types").UserDTO;
    fullName: string;
    admissionNo: string;
    rollNumber: string;
    note: string;
    classId: string | null;
    className: string | null;
    codeVerified: boolean;
    escalated: boolean;
    flagged: boolean;
    method: string | null;
    reviewMessage: string;
    createdAt: string;
    matches: {
        id: string;
        fullName: string;
        admissionNo: string;
        rollNumber: string;
        className: string | null;
        linked: boolean;
        on: string[];
    }[];
    warnings: string[];
}[]>;
export declare function decideClaim(s: Scope, institutionId: string, claimId: string, d: z.infer<typeof decideClaimSchema>): Promise<{
    ok: boolean;
}>;
