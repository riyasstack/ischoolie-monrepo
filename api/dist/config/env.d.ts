import type { S3Config } from "../files/s3-storage";
import type { PushConfig } from "../push/transport";
export type Env = {
    nodeEnv: "development" | "test" | "production";
    host: string;
    port: number;
    databaseUrl: string;
    databaseOwnerRole: string;
    valkeyUrl: string;
    corsOrigins: string[];
    /** Expo Hosting's copies of the web app, when it is on Expo (expo-copies.ts): visitors only. */
    corsCopies: RegExp | null;
    /** Sign-in settings. */
    auth: AuthConfig;
    /** Where files go, and the key private documents are encrypted with. */
    files: FilesEnv;
    /** The bundled media (avatars, photos, GIFs); shipped with the API. */
    seedMediaDir: string;
    /** Push alerts to phones and browsers (docs/NOTIFICATIONS.md). */
    push: PushConfig;
};
export type FilesEnv = {
    encryptionKey: Buffer;
    /** db: the StoredObject table (as the live site today). s3: an S3-compatible bucket (R2). */
    driver: "db" | "s3";
    s3: S3Config | null;
};
/** Sign-in settings (Phase 3). */
export type AuthConfig = {
    workosClientId: string;
    workosApiKey: string;
    /** Where WorkOS sends people back: this API's /v1/auth/callback. */
    workosRedirectUri: string;
    /** Where people land after signing in on the web (the web app). */
    webAppUrl: string;
    /** The only addresses an app sign-in may hand its one-time code to (exact match). */
    appRedirectUris: string[];
    /** Behind Cloudflare: take the visitor's address from CF-Connecting-IP. Otherwise never trust headers for it. */
    trustCloudflare: boolean;
    /** Behind our own reverse proxy: the header it always sets to the visitor's address (lower case), or null. */
    clientIpHeader: string | null;
};
export declare class EnvError extends Error {
    readonly problems: string[];
    constructor(problems: string[]);
}
export declare const isPlaceholder: (value: string) => boolean;
/**
 * Reads and checks the settings. Throws EnvError listing the problems: first every missing or
 * malformed setting at once, then (when those are fine) every deeper problem at once.
 */
export declare function loadEnv(source?: Record<string, string | undefined>): Env;
