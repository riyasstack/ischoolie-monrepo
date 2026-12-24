import type { Db } from "../db/client";
import { RateLimiter } from "../auth/rate-limit";
import type { WithProfile } from "../auth/viewer";
export declare const CONSENT_CODE_MS: number;
export declare const RELATIONSHIPS: readonly ["parent", "guardian"];
export declare class ConsentService {
    private readonly db;
    private readonly workspaceId;
    private readonly now;
    private readonly limits;
    constructor(db: Db, workspaceId: string, now: () => number, limits: RateLimiter);
    /** A locked child makes a code for their guardian. Their older unused codes stop working. */
    createCode(childId: string): Promise<{
        code: string;
        expiresAt: string;
    }>;
    /** An adult member enters a child's code and consents. */
    accept(guardian: WithProfile, code: string, relationship: (typeof RELATIONSHIPS)[number]): Promise<{
        child: {
            id: string;
            handle: string;
            displayName: string;
        };
    }>;
    /** A guardian who consented withdraws it; the child's account locks again. */
    withdraw(guardianId: string, childId: string): Promise<{
        withdrawn: boolean;
    }>;
    /** Your consent status as a child, and the children you've consented for. */
    overview(userId: string, isMinor: boolean): Promise<{
        asChild: {
            status: "granted" | "withdrawn" | "none";
            pendingCodeExpiresAt: string | null;
        } | null;
        asGuardian: {
            id: string;
            handle: string;
            displayName: string;
            consentActive: boolean;
        }[];
    }>;
}
