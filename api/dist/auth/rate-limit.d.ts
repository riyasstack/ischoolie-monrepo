import { type KeyValueStore } from "./store";
export declare const LIMITS: {
    /** Starting a sign-in (web or app), per network address. */
    readonly signInStart: {
        readonly limit: 30;
        readonly windowSeconds: 600;
    };
    /** Coming back from WorkOS, per network address. */
    readonly signInCallback: {
        readonly limit: 30;
        readonly windowSeconds: 600;
    };
    /** Swapping an app code for a token, per network address. */
    readonly appToken: {
        readonly limit: 30;
        readonly windowSeconds: 600;
    };
    /** Creating a profile, per account. */
    readonly onboarding: {
        readonly limit: 20;
        readonly windowSeconds: 3600;
    };
    /** Making consent codes, per child. */
    readonly consentCode: {
        readonly limit: 5;
        readonly windowSeconds: 3600;
    };
    /** Entering consent codes (stops guessing), per guardian. */
    readonly consentAccept: {
        readonly limit: 10;
        readonly windowSeconds: 3600;
    };
};
export declare class RateLimiter {
    private readonly store;
    constructor(store: KeyValueStore);
    check(name: keyof typeof LIMITS, key: string, message?: string): Promise<void>;
    /** The old app's rateLimit(): any key, limit and window. Same default message. */
    hit(key: string, limit: number, windowSeconds: number, message?: string): Promise<void>;
}
