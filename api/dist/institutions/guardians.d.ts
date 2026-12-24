/**
 * Guardian links: one guardian account ↔ one student, each verified on its own. Ported from
 * web/src/server/institutions/guardians.ts.
 *
 * A link becomes active only when all of this is true (the database enforces it too):
 *  1. the institution issued a one-time invitation for that student,
 *  2. the guardian accepted it signed in to their own account and consented,
 *  3. the contact was verified — the account's confirmed email matches, or staff called back,
 *  4. staff validated the relationship itself and recorded how,
 *  5. an adult student agreed.
 * A matching phone number or name is never enough. Every read re-checks the link
 * (classroom.ts › myGuardianLink), so revocation takes effect on the next request.
 */
import type { z } from "zod";
import type { FileStorage } from "../social/storage";
import type { Scope } from "../social/scope";
import type { acceptGuardianSchema, decideGuardianSchema, guardianDetailsSchema } from "@ischoolie/shared/institutions";
import { type UploadedDoc } from "./files";
/** The student asks their institution to invite a guardian. Nothing is shared yet. */
export declare function requestGuardian(s: Scope, institutionId: string, d: z.infer<typeof guardianDetailsSchema>): Promise<{
    ok: boolean;
}>;
/** A student agrees to a link, or (adults only) withdraws, which ends the guardian's access. */
export declare function studentConsent(s: Scope, institutionId: string, linkId: string, granted: boolean): Promise<{
    ok: boolean;
}>;
export declare function listGuardianLinks(s: Scope, institutionId: string): Promise<{
    id: string;
    status: "REJECTED" | "ACTIVE" | "REQUESTED" | "INVITED" | "PENDING_REVIEW" | "REVOKED";
    guardianName: string;
    relationship: string;
    phone: string;
    email: string;
    student: {
        name: string;
        admissionNo: string;
        adult: boolean;
    };
    guardian: import("@ischoolie/shared/types").UserDTO | null;
    files: {
        id: string;
        name: string;
    }[];
    contactMethod: string | null;
    relationshipMethod: string | null;
    studentConsented: boolean;
    scopes: string[];
    codePending: boolean;
    createdAt: string;
}[]>;
/** Invites a guardian for one student, or approves a student's request, with a one-time code. */
export declare function inviteGuardian(s: Scope, institutionId: string, d: z.infer<typeof guardianDetailsSchema> & {
    studentId: string;
}): Promise<{
    code: string;
    expiresAt: string;
}>;
export declare function issueGuardianCode(s: Scope, institutionId: string, linkId: string): Promise<{
    code: string;
    expiresAt: string;
}>;
export declare function decideGuardian(s: Scope, institutionId: string, linkId: string, d: z.infer<typeof decideGuardianSchema>): Promise<{
    id: string;
    status: "REJECTED" | "ACTIVE" | "REQUESTED" | "INVITED" | "PENDING_REVIEW" | "REVOKED";
    guardianName: string;
    relationship: string;
    phone: string;
    email: string;
    student: {
        name: string;
        admissionNo: string;
        adult: boolean;
    };
    guardian: import("@ischoolie/shared/types").UserDTO | null;
    files: {
        id: string;
        name: string;
    }[];
    contactMethod: string | null;
    relationshipMethod: string | null;
    studentConsented: boolean;
    scopes: string[];
    codePending: boolean;
    createdAt: string;
}[]>;
export declare function revokeGuardian(s: Scope, institutionId: string, linkId: string): Promise<{
    id: string;
    status: "REJECTED" | "ACTIVE" | "REQUESTED" | "INVITED" | "PENDING_REVIEW" | "REVOKED";
    guardianName: string;
    relationship: string;
    phone: string;
    email: string;
    student: {
        name: string;
        admissionNo: string;
        adult: boolean;
    };
    guardian: import("@ischoolie/shared/types").UserDTO | null;
    files: {
        id: string;
        name: string;
    }[];
    contactMethod: string | null;
    relationshipMethod: string | null;
    studentConsented: boolean;
    scopes: string[];
    codePending: boolean;
    createdAt: string;
}[]>;
export declare function acceptGuardian(s: Scope, d: z.infer<typeof acceptGuardianSchema>): Promise<{
    id: string;
    status: string;
}>;
export declare function addGuardianEvidence(s: Scope, storage: FileStorage, linkId: string, file: UploadedDoc): Promise<{
    ok: boolean;
}>;
/** The guardian withdraws consent: access ends and so does the link. */
export declare function leaveGuardian(s: Scope, linkId: string): Promise<{
    ok: boolean;
}>;
/** One child, limited to the scopes the institution approved for this guardian. */
export declare function guardianWorkspace(s: Scope, linkId: string): Promise<{
    id: string;
    student: {
        fullName: string;
    };
    relationship: string;
    institution: {
        slug: string;
        name: string;
    };
    class: {
        label: string;
        year: string;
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
    }[] | null;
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
    }[] | null;
    scopes: string[];
}>;
