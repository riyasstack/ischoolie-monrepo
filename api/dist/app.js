"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.BODY_LIMIT = void 0;
exports.createApp = createApp;
/**
 * Builds the HTTP application with the protections every route gets:
 * - Helmet security headers (a JSON API: nothing may be framed, run or loaded from its responses)
 * - CORS only for the origins listed in CORS_ORIGINS, with credentials (cookies, from Phase 3), and
 *   for Expo Hosting's copies of the web app (config/expo-copies.ts), which stay visitors
 * - cross-origin protection for state-changing requests (Fetch Metadata / Origin check)
 * - JSON bodies only, at most 100 KB
 * - every route under /v1
 */
require("reflect-metadata");
const core_1 = require("@nestjs/core");
const common_1 = require("@nestjs/common");
const express_1 = __importDefault(require("express"));
const helmet_1 = __importDefault(require("helmet"));
const app_module_1 = require("./app.module");
const envelope_1 = require("./common/envelope");
exports.BODY_LIMIT = "100kb";
/** Turns body-parser failures into short JSON errors instead of Express's HTML error page. */
const bodyErrors = (err, req, res, next) => {
    const fail = (status, code, message) => res.status(status).json({ error: { code, message, requestId: req.requestId } });
    if (err?.type === "entity.too.large")
        fail(413, "PAYLOAD_TOO_LARGE", `Request body is larger than ${exports.BODY_LIMIT}.`);
    else if (err?.type === "entity.parse.failed")
        fail(400, "VALIDATION", "Request body must be JSON.");
    else if (err?.type === "encoding.unsupported" || err?.type === "charset.unsupported")
        fail(415, "UNSUPPORTED_MEDIA", "Unsupported body encoding.");
    else
        next(err);
};
async function createApp(config, deps) {
    const logger = config.nodeEnv === "production" ? ["log", "warn", "error"] : config.nodeEnv === "test" ? ["error"] : ["log", "warn", "error", "debug"];
    const app = await core_1.NestFactory.create(app_module_1.AppModule.register(deps), {
        bodyParser: false,
        logger,
        return503OnClosing: true,
    });
    app.disable("x-powered-by");
    app.use(envelope_1.requestId);
    app.use((0, helmet_1.default)({
        contentSecurityPolicy: { useDefaults: false, directives: { defaultSrc: ["'none'"], frameAncestors: ["'none'"] } },
        // Our own subdomains (the web app) may embed files the API serves; other sites may not.
        // Photos, videos and GIFs are the exception (social/routes/media.controller.ts).
        crossOriginResourcePolicy: { policy: "same-site" },
    }));
    const allowed = new Set(config.corsOrigins);
    app.enableCors({
        origin: (origin, done) => done(null, !!origin && (allowed.has(origin) || !!config.corsCopies?.test(origin))),
        credentials: true,
        methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
        allowedHeaders: ["authorization", "content-type", "idempotency-key"],
        exposedHeaders: ["retry-after"],
        maxAge: 600,
    });
    app.enableCsrfProtection({ trustedOrigins: config.corsOrigins });
    app.use(express_1.default.json({ limit: exports.BODY_LIMIT, strict: true, type: "application/json" }));
    // Private documents (evidence, guardian documents, class resources) are refused before they're
    // read when they can't fit, with the old API's wording.
    app.use(/^\/v1\/(institution-applications\/[^/]+\/files|me\/guardian\/[^/]+\/files|workspace\/institutions\/[^/]+\/classes\/[^/]+\/resources)$/, (req, res, next) => {
        if (req.method === "POST" && Number(req.headers["content-length"] ?? 0) > 4 * 1024 * 1024 + 64 * 1024) {
            res.status(413).json({ error: { code: "PAYLOAD_TOO_LARGE", message: "Documents must be 4 MB or smaller.", requestId: req.requestId } });
            return;
        }
        next();
    });
    // Upload parts are raw bytes, 4 MB each (see social/media.ts).
    app.use(/^\/v1\/media\/uploads\/[^/]+\/parts\/\d+$/, express_1.default.raw({ type: () => true, limit: "4200kb" }));
    app.use(bodyErrors);
    app.enableVersioning({ type: common_1.VersioningType.URI, defaultVersion: "1" });
    app.enableShutdownHooks();
    return app;
}
//# sourceMappingURL=app.js.map