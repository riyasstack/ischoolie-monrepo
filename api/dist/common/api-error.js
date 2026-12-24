"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.sessionEnded = exports.signInRequired = exports.tooMany = exports.conflict = exports.invalid = exports.notFound = exports.ApiError = void 0;
exports.forbidden = forbidden;
/**
 * Errors the API returns on purpose. Same codes, statuses and body as the old API
 * (web/src/server/api/errors.ts), so the apps handle both alike:
 *
 *   { "error": { "code": "NOT_FOUND", "message": "…", "details": …, "requestId": "…" } }
 *
 * Codes added by the new API (age and consent stages, sign-in) are at the end of the table.
 * Never the internals.
 */
const common_1 = require("@nestjs/common");
const STATUS = {
    VALIDATION: 400,
    NOT_FOUND: 404,
    FORBIDDEN: 403,
    CONFLICT: 409,
    RATE_LIMITED: 429,
    SESSION_REQUIRED: 401,
    SESSION_EXPIRED: 401,
    AUTH_NOT_CONFIGURED: 503,
    SIGN_UP_REQUIRED: 401,
    ONBOARDING_REQUIRED: 403,
    CSRF: 403,
    PAYLOAD_TOO_LARGE: 413,
    UNSUPPORTED_MEDIA: 415,
    BLOCKED: 403,
    PROTECTED: 403,
    GONE: 410,
    INTERNAL: 500,
    // New API only
    AGE_REQUIRED: 403,
    UNDER_MINIMUM_AGE: 403,
    GUARDIAN_CONSENT_REQUIRED: 403,
    ACCOUNT_SUSPENDED: 403,
    EMAIL_NOT_VERIFIED: 403,
    ADULT_REQUIRED: 403,
    INVALID_CODE: 400,
    NOT_ALLOWED: 403,
    SERVICE_UNAVAILABLE: 503,
};
class ApiError extends common_1.HttpException {
    code;
    details;
    constructor(code, message, details) {
        super(message, STATUS[code]);
        this.code = code;
        this.details = details;
    }
}
exports.ApiError = ApiError;
// Same helpers and wording as the old API.
const notFound = (what = "That page") => new ApiError("NOT_FOUND", `${what} doesn’t exist.`);
exports.notFound = notFound;
const invalid = (message, details) => new ApiError("VALIDATION", message, details);
exports.invalid = invalid;
const conflict = (message) => new ApiError("CONFLICT", message);
exports.conflict = conflict;
const tooMany = (message, retryAfterSec) => new ApiError("RATE_LIMITED", message, { retryAfterSec });
exports.tooMany = tooMany;
const signInRequired = () => new ApiError("SIGN_UP_REQUIRED", "Sign up or log in to do that.");
exports.signInRequired = signInRequired;
const sessionEnded = () => new ApiError("SESSION_EXPIRED", "You've been signed out. Sign in again.");
exports.sessionEnded = sessionEnded;
/** forbidden("msg") as in the old API, or forbidden(code, "msg") for the new stage codes. */
function forbidden(codeOrMessage, message) {
    if (message === undefined)
        return new ApiError("FORBIDDEN", codeOrMessage ?? "You can’t do that.");
    return new ApiError(codeOrMessage, message);
}
//# sourceMappingURL=api-error.js.map