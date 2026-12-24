import type { Db } from "../db/client";
import { type WorkosAccount, type WorkosPort } from "./workos";
export declare const LIFETIMES: {
    readonly webIdle: number;
    readonly webMax: number;
    readonly appIdle: number;
    readonly appCode: number;
    readonly workosCheck: number;
    readonly touch: number;
};
export type SessionKind = "web" | "app";
export interface SessionInfo {
    id: string;
    kind: SessionKind;
    subject: string;
    email: string;
    emailVerified: boolean;
    name: string;
    userId: string | null;
    workosSessionId: string | null;
    /** When this session was created, i.e. when the person signed in (ms). */
    signedInAt: number;
}
/** Timestamps are stored as UTC without a time zone ("2026-12-09 10:00:00.000"). */
export declare const toDb: (ms: number) => string;
export declare const fromDb: (s: string) => number;
export declare class SessionService {
    private readonly db;
    private readonly workos;
    private readonly workspaceId;
    private readonly now;
    constructor(db: Db, workos: WorkosPort, workspaceId: string, now: () => number);
    /** The profile linked to a WorkOS account, if it has one. */
    userIdFor(subject: string): Promise<string | null>;
    /** Whether iSchoolie has suspended this profile (it can't sign in). */
    isSuspended(userId: string): Promise<boolean>;
    private insert;
    /** A web session; returns the token for the cookie and how long the cookie may live. */
    createWebSession(account: WorkosAccount, userId: string | null): Promise<{
        token: string;
        maxAgeMs: number;
    }>;
    /** An app sign-in waiting for its one-time code to be swapped (bound to the app's PKCE challenge). */
    createAppCode(account: WorkosAccount, userId: string | null, challenge: string): Promise<string>;
    /** Swaps an app's one-time code + PKCE verifier for its session token, once. */
    exchangeAppCode(code: string, verifier: string): Promise<string | null>;
    /**
     * The live session behind a token, or null. Slides the expiry while it's used, asks WorkOS
     * every few minutes whether it ended its session, and links a session started before onboarding.
     */
    resolve(token: string, kind: SessionKind): Promise<SessionInfo | null>;
    /** Ends the session behind this token (sign-out). Returns it, for the WorkOS sign-out link. */
    revoke(token: string): Promise<{
        workosSessionId: string | null;
    } | null>;
}
