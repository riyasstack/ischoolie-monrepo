import type { Tx } from "../db/tx";
import type { Ctx } from "../auth/access";
import { type Permission } from "@ischoolie/shared/institutions";
import type { Scope } from "../social/scope";
export interface StaffAccess {
    institution: {
        id: string;
        slug: string;
        name: string;
        status: "VERIFIED" | "SUSPENDED" | "REVOKED";
    };
    membershipId: string;
    roles: string[];
    permissions: Set<Permission>;
    /** Classes this person currently teaches, with their responsibility. */
    classes: Map<string, Set<"CLASS_TEACHER" | "SUBJECT_TEACHER">>;
}
/** An active, unexpired membership (the old activeMembership()). */
export declare const activeMembership: (now?: Date) => import("drizzle-orm").SQL<unknown> | undefined;
/**
 * Staff access, or an error that doesn't reveal whether the institution exists. `write` also
 * requires the institution to be verified right now: a suspended one is read-only and a revoked
 * one is closed.
 */
export declare function staffAccess(s: Scope, institutionId: string, opts?: {
    write?: boolean;
}): Promise<StaffAccess>;
export declare const can: (a: StaffAccess, perm: Permission) => boolean;
export declare function need(a: StaffAccess, perm: Permission): void;
/** What this person may do with one class. */
export declare function classAbilities(a: StaffAccess, classId: string): {
    read: boolean;
    /** Names and roll numbers. */
    roster: boolean;
    /** Admission numbers, birth dates and account links. */
    records: boolean;
    reviewEnrollment: boolean;
    publish: boolean;
    update: boolean;
};
export declare function platformRole(s: Scope): Promise<"REVIEWER" | "ADMIN" | null>;
export declare function needPlatform(s: Scope, admin?: boolean): Promise<"ADMIN" | "REVIEWER">;
export interface Notice {
    userId: string;
    /** Shown in the recipient's alerts. Never includes a child's details. */
    text: string;
    href: string;
}
/**
 * Records who did what and tells the people concerned, in the request's transaction. Notices are
 * keyed by the audit event, so a retried request (which fails its state check) can't repeat them.
 */
export declare function record(db: Tx, ctx: Ctx, e: {
    institutionId?: string | null;
    action: string;
    target: [type: string, id: string];
    summary: string;
    notify?: Notice[];
}): Promise<void>;
/** Active staff whose roles include a permission (to notify reviewers). A database function: no staff list is read. */
export declare function staffWith(db: Tx, institutionId: string, perm: Permission): Promise<string[]>;
/** The current teachers of a class (to notify them). */
export declare function classTeachers(db: Tx, classId: string): Promise<string[]>;
export declare function platformStaff(db: Tx): Promise<string[]>;
/** Throws when a guarded status change matched nothing: someone else acted first. */
export declare function changed(r: {
    rowCount: number | null;
}, message?: string): void;
/** Display names for the plain user ids kept on history rows. */
export declare function namesOf(s: Scope, ids: (string | null | undefined)[]): Promise<Map<string, string>>;
/** A one-time code to hand over in person or on paper (30 days); only its hash is stored. */
export declare function newCode(): {
    code: string;
    hash: string;
    expiresAt: Date;
};
export declare const hashCode: (code: string) => string;
export declare const day: (d: Date | null | undefined) => string | null;
