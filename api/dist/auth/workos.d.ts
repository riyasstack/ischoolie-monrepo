export interface WorkosAccount {
    /** The WorkOS user id (AuthIdentity.subject). */
    id: string;
    email: string;
    emailVerified: boolean;
    name: string;
    /** The WorkOS session, so a WorkOS sign-out or password reset can end ours too. */
    sessionId: string | null;
}
export interface WorkosPort {
    /** Where to send the browser to sign in (AuthKit's hosted pages), with PKCE. */
    authorizationUrl(input: {
        state: string;
        codeChallenge: string;
        screenHint?: "sign-up" | "sign-in";
        maxAgeSeconds?: number;
        loginHint?: string;
    }): string;
    /** Swaps the code WorkOS sent back for the verified account. */
    authenticate(code: string, codeVerifier: string): Promise<WorkosAccount>;
    /** Whether WorkOS ended this session (sign-out elsewhere, password reset, suspension). */
    sessionRevoked(userId: string, sessionId: string): Promise<boolean>;
    /** WorkOS's sign-out page for a session, returning to our web app. */
    logoutUrl(sessionId: string, returnTo: string): string;
    /** A one-time link to WorkOS's page for setting a new password, for this account's email. */
    passwordResetUrl(email: string): Promise<string>;
}
export declare const WORKOS: unique symbol;
export declare class WorkosClient implements WorkosPort {
    private readonly config;
    private readonly workos;
    constructor(config: {
        clientId: string;
        apiKey: string;
        redirectUri: string;
    });
    authorizationUrl(input: {
        state: string;
        codeChallenge: string;
        screenHint?: "sign-up" | "sign-in";
        maxAgeSeconds?: number;
        loginHint?: string;
    }): string;
    authenticate(code: string, codeVerifier: string): Promise<WorkosAccount>;
    sessionRevoked(userId: string, sessionId: string): Promise<boolean>;
    logoutUrl(sessionId: string, returnTo: string): string;
    passwordResetUrl(email: string): Promise<string>;
}
