/** 256 random bits, URL-safe: session tokens, one-time codes, sign-in state. */
export declare const newToken: () => string;
/** The stored form of a token or code. */
export declare const hashToken: (value: string) => string;
/** PKCE (S256): the challenge an app sent at the start must match the verifier it sends at the end. */
export declare const pkceChallenge: (verifier: string) => string;
export declare const isPkceChallenge: (s: string) => boolean;
export declare const isPkceVerifier: (s: string) => boolean;
/** Ids for new rows. */
export declare const newId: () => `${string}-${string}-${string}-${string}-${string}`;
export declare function newHumanCode(): string;
export declare const normalizeHumanCode: (s: string) => string;
export declare const hashHumanCode: (s: string) => string;
