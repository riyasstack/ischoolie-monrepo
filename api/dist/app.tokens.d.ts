/** Injection tokens for things created outside Nest (in main.ts, or by tests). */
export declare const DB: unique symbol;
export declare const AUTH_CONFIG: unique symbol;
/** The live workspace's id (rls.live_workspace_id()), resolved once at startup. */
export declare const WORKSPACE_ID: unique symbol;
/** Milliseconds since 1970; tests move time forward. */
export declare const CLOCK: unique symbol;
