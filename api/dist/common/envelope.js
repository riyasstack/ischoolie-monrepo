"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ErrorFilter = exports.EnvelopeInterceptor = exports.Raw = exports.RAW = void 0;
exports.requestId = requestId;
/**
 * The response format, identical to the old API's (web/src/server/api/http.ts):
 *
 *   success  200 { "data": … }                      Cache-Control: private, no-store
 *   failure  4xx/5xx { "error": { code, message, details, requestId } }
 *
 * Every response carries X-Request-Id; failures with a wait time carry Retry-After. Unexpected
 * errors are logged with the request id and answered with a plain INTERNAL error.
 */
const common_1 = require("@nestjs/common");
const core_1 = require("@nestjs/core");
const node_crypto_1 = require("node:crypto");
const rxjs_1 = require("rxjs");
const zod_1 = require("zod");
const api_error_1 = require("./api-error");
/** Routes that answer in their own format (the health check, redirects). */
exports.RAW = "isc:raw";
const Raw = () => (0, common_1.SetMetadata)(exports.RAW, true);
exports.Raw = Raw;
/** Gives every request an id (logs and responses). */
function requestId(req, res, next) {
    const id = (0, node_crypto_1.randomUUID)();
    req.requestId = id;
    res.setHeader("X-Request-Id", id);
    next();
}
let EnvelopeInterceptor = class EnvelopeInterceptor {
    reflector;
    constructor(reflector) {
        this.reflector = reflector;
    }
    intercept(context, next) {
        const raw = this.reflector.getAllAndOverride(exports.RAW, [context.getHandler(), context.getClass()]);
        if (raw)
            return next.handle();
        const res = context.switchToHttp().getResponse();
        return next.handle().pipe((0, rxjs_1.map)((data) => {
            if (!res.headersSent) {
                res.setHeader("Cache-Control", "private, no-store");
                // The old API answered every success with 200, POST included.
                if (res.statusCode === 201)
                    res.status(200);
            }
            return { data: data ?? null };
        }));
    }
};
exports.EnvelopeInterceptor = EnvelopeInterceptor;
exports.EnvelopeInterceptor = EnvelopeInterceptor = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [core_1.Reflector])
], EnvelopeInterceptor);
/** Unique-constraint violations become CONFLICT, as in the old API. */
function isUniqueViolation(e) {
    for (let x = e, i = 0; x && i < 5; x = x.cause, i++) {
        if (x.code === "23505")
            return true;
    }
    return false;
}
/** Errors Nest or Express raise themselves, in the old API's terms. */
function fromHttpException(e) {
    const status = e.getStatus();
    const body = e.getResponse();
    const text = typeof body === "string" ? body : typeof body?.message === "string" ? body.message : e.message;
    if (status === 404)
        return new api_error_1.ApiError("NOT_FOUND", "Unknown API route.");
    // Multer's limit on uploads: the old API's wording.
    if (status === 413)
        return new api_error_1.ApiError("PAYLOAD_TOO_LARGE", text === "File too large" ? "Files must be 40 MB or smaller." : text);
    if (status === 415)
        return new api_error_1.ApiError("UNSUPPORTED_MEDIA", text);
    if (status === 429)
        return new api_error_1.ApiError("RATE_LIMITED", text);
    if (status === 401)
        return new api_error_1.ApiError("SESSION_REQUIRED", text);
    if (status === 403)
        return new api_error_1.ApiError(/cross-origin|csrf/i.test(text) ? "CSRF" : "FORBIDDEN", /cross-origin|csrf/i.test(text) ? "Cross-site request rejected." : text);
    if (status === 503)
        return new api_error_1.ApiError("SERVICE_UNAVAILABLE", text);
    if (status >= 500)
        return new api_error_1.ApiError("INTERNAL", "Something went wrong. Try again.");
    return new api_error_1.ApiError("VALIDATION", text);
}
let ErrorFilter = class ErrorFilter {
    log = new common_1.Logger("api");
    catch(exception, host) {
        const ctx = host.switchToHttp();
        const req = ctx.getRequest();
        const res = ctx.getResponse();
        const requestId = req.requestId ?? (0, node_crypto_1.randomUUID)();
        let err;
        if (exception instanceof api_error_1.ApiError)
            err = exception;
        else if (exception instanceof zod_1.ZodError) {
            err = new api_error_1.ApiError("VALIDATION", exception.issues[0]?.message ?? "Invalid request.", exception.issues.map((i) => ({ path: i.path.join("."), message: i.message })));
        }
        else if (isUniqueViolation(exception))
            err = new api_error_1.ApiError("CONFLICT", "That already exists.");
        else if (exception instanceof common_1.HttpException)
            err = fromHttpException(exception);
        else {
            err = new api_error_1.ApiError("INTERNAL", "Something went wrong. Try again.");
            const e = exception instanceof Error ? exception : new Error(String(exception));
            this.log.error(`unhandled ${req.method} ${req.path} [${requestId}]: ${e.name}: ${e.message}`, e.stack?.split("\n").slice(0, 6).join(" | "));
        }
        if (res.headersSent)
            return;
        res.setHeader("X-Request-Id", requestId);
        res.setHeader("Cache-Control", "private, no-store");
        const retry = err.details?.retryAfterSec;
        if (err.code === "RATE_LIMITED" && retry)
            res.setHeader("Retry-After", String(retry));
        res.status(err.getStatus()).json({ error: { code: err.code, message: err.message, details: err.details, requestId } });
    }
};
exports.ErrorFilter = ErrorFilter;
exports.ErrorFilter = ErrorFilter = __decorate([
    (0, common_1.Catch)()
], ErrorFilter);
//# sourceMappingURL=envelope.js.map