import type { Db } from "../db/client";
import { RateLimiter } from "../auth/rate-limit";
import type { ViewerAt } from "../auth/viewer";
export declare const PROVIDER = "workos";
export declare class AccountsService {
    private readonly db;
    private readonly workspaceId;
    private readonly now;
    private readonly limits;
    constructor(db: Db, workspaceId: string, now: () => number, limits: RateLimiter);
    handleAvailable(handle: string): Promise<{
        available: boolean;
        reason: string | null;
    }>;
    onboard(v: ViewerAt<"onboarding">, input: {
        handle: string;
        displayName: string;
        birthDate: string;
    }): Promise<{
        handle: string;
    }>;
    /** A profile from before age checks records its date of birth, once. */
    recordAge(userId: string, birthDate: string): Promise<{
        recorded: boolean;
    }>;
}
