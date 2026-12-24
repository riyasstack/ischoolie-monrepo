/**
 * Errors the API returns on purpose. Same codes, statuses and body as the old API
 * (web/src/server/api/errors.ts), so the apps handle both alike:
 *
 *   { "error": { "code": "NOT_FOUND", "message": "…", "details": …, "requestId": "…" } }
 *
 * Codes added by the new API (age and consent stages, sign-in) are at the end of the table.
 * Never the internals.
 */
import { HttpException } from "@nestjs/common";
declare const STATUS: {
    readonly VALIDATION: 400;
    readonly NOT_FOUND: 404;
    readonly FORBIDDEN: 403;
    readonly CONFLICT: 409;
    readonly RATE_LIMITED: 429;
    readonly SESSION_REQUIRED: 401;
    readonly SESSION_EXPIRED: 401;
    readonly AUTH_NOT_CONFIGURED: 503;
    readonly SIGN_UP_REQUIRED: 401;
    readonly ONBOARDING_REQUIRED: 403;
    readonly CSRF: 403;
    readonly PAYLOAD_TOO_LARGE: 413;
    readonly UNSUPPORTED_MEDIA: 415;
    readonly BLOCKED: 403;
    readonly PROTECTED: 403;
    readonly GONE: 410;
    readonly INTERNAL: 500;
    readonly AGE_REQUIRED: 403;
    readonly UNDER_MINIMUM_AGE: 403;
    readonly GUARDIAN_CONSENT_REQUIRED: 403;
    readonly ACCOUNT_SUSPENDED: 403;
    readonly EMAIL_NOT_VERIFIED: 403;
    readonly ADULT_REQUIRED: 403;
    readonly INVALID_CODE: 400;
    readonly NOT_ALLOWED: 403;
    readonly SERVICE_UNAVAILABLE: 503;
};
export type ErrorCode = keyof typeof STATUS;
export declare class ApiError extends HttpException {
    readonly code: ErrorCode;
    readonly details?: unknown | undefined;
    constructor(code: ErrorCode, message: string, details?: unknown | undefined);
}
export declare const notFound: (what?: string) => ApiError;
export declare const invalid: (message: string, details?: unknown) => ApiError;
export declare const conflict: (message: string) => ApiError;
export declare const tooMany: (message: string, retryAfterSec: number) => ApiError;
export declare const signInRequired: () => ApiError;
export declare const sessionEnded: () => ApiError;
/** forbidden("msg") as in the old API, or forbidden(code, "msg") for the new stage codes. */
export declare function forbidden(codeOrMessage?: string, message?: string): ApiError;
export {};
