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
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthController = void 0;
/**
 * Signing in and out.
 *
 * Web:  GET /v1/auth/login → WorkOS → GET /v1/auth/callback → session cookie → back to the web app.
 * App:  the app makes a PKCE verifier and opens GET /v1/auth/app with its challenge → WorkOS →
 *       GET /v1/auth/callback → the app's own address with a one-time code → the app sends
 *       POST /v1/auth/app/token { code, verifier } and gets its session token.
 *
 * Every sign-in also runs PKCE between us and WorkOS, and a short-lived cookie ties it to the
 * browser that started it, so nobody can finish a sign-in in someone else's browser.
 */
const common_1 = require("@nestjs/common");
const node_crypto_1 = require("node:crypto");
const zod_1 = require("zod");
const app_tokens_1 = require("../app.tokens");
const api_error_1 = require("../common/api-error");
const zod_pipe_1 = require("../common/zod.pipe");
const expo_copies_1 = require("../config/expo-copies");
const client_ip_1 = require("./client-ip");
const cookies_1 = require("./cookies");
const rate_limit_1 = require("./rate-limit");
const sessions_service_1 = require("./sessions.service");
const store_1 = require("./store");
const tokens_1 = require("./tokens");
const viewer_1 = require("./viewer");
const access_1 = require("./access");
const workos_1 = require("./workos");
const SIGN_IN_SECONDS = 600;
/** How recent a sign-in must be to change the password without signing in again. */
const RECENT_SIGN_IN_SECONDS = 600;
/** A path inside the web app to return to: same site only ("/x", never "//x" or "/\x"). */
const nextPath = zod_1.z
    .string()
    .max(500)
    .regex(/^\/(?![/\\])[^\s\\]*$/, "must be a path in the web app")
    .default("/");
const screen = zod_1.z.enum(["sign-in", "sign-up"]).optional();
const loginQuery = zod_1.z.strictObject({ next: nextPath, screen });
const appQuery = zod_1.z.strictObject({
    challenge: zod_1.z.string().refine(tokens_1.isPkceChallenge, "must be an S256 PKCE challenge"),
    state: zod_1.z.string().regex(/^[A-Za-z0-9_-]{16,200}$/, "must be 16-200 URL-safe characters"),
    redirect: zod_1.z.string().max(500),
    screen,
    /** Ask for the sign-in again unless the last one was a moment ago (before a password change). */
    fresh: zod_1.z.literal("1").optional(),
});
const callbackQuery = zod_1.z.object({
    code: zod_1.z.string().max(500).optional(),
    state: zod_1.z.string().max(200).optional(),
    error: zod_1.z.string().max(200).optional(),
});
const tokenBody = zod_1.z.strictObject({
    code: zod_1.z.string().regex(/^[A-Za-z0-9_-]{43}$/, "invalid code"),
    verifier: zod_1.z.string().refine(tokens_1.isPkceVerifier, "must be a PKCE verifier"),
});
function sameText(a, b) {
    const x = Buffer.from(a);
    const y = Buffer.from(b);
    return x.length === y.length && (0, node_crypto_1.timingSafeEqual)(x, y);
}
let AuthController = class AuthController {
    config;
    workos;
    store;
    limits;
    sessions;
    now;
    constructor(config, workos, store, limits, sessions, now) {
        this.config = config;
        this.workos = workos;
        this.store = store;
        this.limits = limits;
        this.sessions = sessions;
        this.now = now;
    }
    ip(req) {
        return (0, client_ip_1.clientIp)(req, this.config.trustCloudflare, this.config.clientIpHeader);
    }
    async start(res, pending, screenHint, extra = {}, status = 302) {
        const state = (0, tokens_1.newToken)();
        await this.store.put(`signin:${(0, tokens_1.hashToken)(state)}`, JSON.stringify(pending), SIGN_IN_SECONDS);
        (0, cookies_1.setSignInCookie)(res, state, SIGN_IN_SECONDS * 1000);
        res.setHeader("Cache-Control", "no-store");
        res.redirect(status, this.workos.authorizationUrl({ state, codeChallenge: (0, tokens_1.pkceChallenge)(pending.verifier), ...(screenHint ? { screenHint } : {}), ...extra }));
    }
    /**
     * Change (or set) the password: WorkOS keeps passwords, so this hands the person to WorkOS's
     * reset page for their own account. That skips the emailed link, so it needs a sign-in in the
     * last 10 minutes; otherwise they sign in again first and come back to Settings. A reset ends
     * every session of the account (WorkOS revokes them; ours follow within 5 minutes).
     */
    async password(req, res) {
        const back = (q) => res.redirect(303, `${this.config.webAppUrl}/settings/account${q}`);
        const presented = (0, viewer_1.presentedToken)(req);
        const session = presented ? await this.sessions.resolve(presented.token, presented.kind) : null;
        if (!session)
            return res.redirect(303, `${this.config.webAppUrl}/signin?next=${encodeURIComponent("/settings/account")}`);
        if (this.now() - session.signedInAt > RECENT_SIGN_IN_SECONDS * 1000) {
            return this.start(res, { kind: "web", verifier: (0, tokens_1.newToken)(), next: "/settings/account?password=ready" }, "sign-in", { maxAgeSeconds: RECENT_SIGN_IN_SECONDS, loginHint: session.email || undefined }, 303);
        }
        try {
            return res.redirect(303, await this.workos.passwordResetUrl(session.email));
        }
        catch {
            return back("?password=failed");
        }
    }
    /**
     * The same for the app, which can't follow a redirect with its token: the address of WorkOS's
     * page, or null when the person has to sign in again first (GET /v1/auth/app?fresh=1).
     */
    async appPassword(req, res) {
        res.setHeader("Cache-Control", "no-store");
        const presented = (0, viewer_1.presentedToken)(req);
        const session = presented ? await this.sessions.resolve(presented.token, presented.kind) : null;
        if (!session)
            throw new api_error_1.ApiError("SESSION_REQUIRED", "Log in again to change your password.");
        if (this.now() - session.signedInAt > RECENT_SIGN_IN_SECONDS * 1000)
            return { url: null };
        return { url: await this.workos.passwordResetUrl(session.email) };
    }
    /** Web sign-in: off to WorkOS, then back to `next` in the web app. */
    async login(req, res, q) {
        await this.limits.check("signInStart", this.ip(req));
        await this.start(res, { kind: "web", verifier: (0, tokens_1.newToken)(), next: q.next }, q.screen);
    }
    /** App sign-in: the app's PKCE challenge, its own state, and one of the allowed return addresses. */
    async app(req, res, q) {
        await this.limits.check("signInStart", this.ip(req));
        if (!this.config.appRedirectUris.includes(q.redirect)) {
            // Expo's copies of the website sign in on its main address instead (config/expo-copies.ts).
            if (URL.canParse(q.redirect) && (0, expo_copies_1.expoCopiesOf)(this.config.webAppUrl)?.test(new URL(q.redirect).origin)) {
                return res.redirect(303, `${this.config.webAppUrl}/${q.screen === "sign-up" ? "signup" : "signin"}`);
            }
            throw (0, api_error_1.invalid)("That return address isn't allowed.");
        }
        await this.start(res, { kind: "app", verifier: (0, tokens_1.newToken)(), challenge: q.challenge, appState: q.state, redirect: q.redirect }, q.screen, q.fresh ? { maxAgeSeconds: RECENT_SIGN_IN_SECONDS } : {});
    }
    /** WorkOS sends the browser back here. */
    async callback(req, res, q) {
        res.setHeader("Cache-Control", "no-store");
        (0, cookies_1.clearSignInCookie)(res);
        const toWeb = (error) => res.redirect(303, `${this.config.webAppUrl}/signin?error=${error}`);
        await this.limits.check("signInCallback", this.ip(req));
        // The sign-in must have started in this same browser, and each one finishes once.
        const cookie = (0, cookies_1.readCookie)(req, cookies_1.SIGN_IN_COOKIE);
        if (!q.state || !cookie || !sameText(cookie, q.state))
            return toWeb("expired");
        const raw = await this.store.take(`signin:${(0, tokens_1.hashToken)(q.state)}`);
        if (!raw)
            return toWeb("expired");
        const pending = JSON.parse(raw);
        const fail = (error) => {
            if (pending.kind === "web")
                return toWeb(error);
            const to = new URL(pending.redirect);
            to.searchParams.set("error", error);
            to.searchParams.set("state", pending.appState);
            return res.redirect(303, to.toString());
        };
        if (q.error || !q.code)
            return fail("cancelled");
        let account;
        try {
            account = await this.workos.authenticate(q.code, pending.verifier);
        }
        catch {
            return fail("failed");
        }
        const userId = await this.sessions.userIdFor(account.id);
        if (userId && (await this.sessions.isSuspended(userId)))
            return fail("suspended");
        if (pending.kind === "web") {
            const { token, maxAgeMs } = await this.sessions.createWebSession(account, userId);
            (0, cookies_1.setSessionCookie)(res, token, maxAgeMs);
            return res.redirect(303, `${this.config.webAppUrl}${pending.next}`);
        }
        const code = await this.sessions.createAppCode(account, userId, pending.challenge);
        const to = new URL(pending.redirect);
        to.searchParams.set("code", code);
        to.searchParams.set("state", pending.appState);
        return res.redirect(303, to.toString());
    }
    /** The app swaps its one-time code (with the PKCE verifier only it knows) for its session token. */
    async appToken(req, res, body) {
        await this.limits.check("appToken", this.ip(req));
        res.setHeader("Cache-Control", "no-store");
        const token = await this.sessions.exchangeAppCode(body.code, body.verifier);
        if (!token)
            throw new api_error_1.ApiError("INVALID_CODE", "That sign-in has expired. Sign in again.");
        return { token };
    }
    /** Signs out this session. Returns WorkOS's sign-out page, which ends the WorkOS session too. */
    async logout(req, res) {
        (0, cookies_1.clearSessionCookie)(res);
        const presented = (0, viewer_1.presentedToken)(req);
        const ended = presented ? await this.sessions.revoke(presented.token) : null;
        const logoutUrl = ended?.workosSessionId ? this.workos.logoutUrl(ended.workosSessionId, this.config.webAppUrl) : null;
        return { logoutUrl };
    }
};
exports.AuthController = AuthController;
__decorate([
    (0, common_1.Post)("password"),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "password", null);
__decorate([
    (0, common_1.Post)("app/password"),
    (0, common_1.HttpCode)(200),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Res)({ passthrough: true })),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "appPassword", null);
__decorate([
    (0, common_1.Get)("login"),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Res)()),
    __param(2, (0, common_1.Query)(new zod_pipe_1.ZodPipe(loginQuery))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object, Object]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "login", null);
__decorate([
    (0, common_1.Get)("app"),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Res)()),
    __param(2, (0, common_1.Query)(new zod_pipe_1.ZodPipe(appQuery))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object, Object]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "app", null);
__decorate([
    (0, common_1.Get)("callback"),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Res)()),
    __param(2, (0, common_1.Query)(new zod_pipe_1.ZodPipe(callbackQuery))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object, Object]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "callback", null);
__decorate([
    (0, common_1.Post)("app/token"),
    (0, common_1.HttpCode)(200),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Res)({ passthrough: true })),
    __param(2, (0, common_1.Body)(new zod_pipe_1.ZodPipe(tokenBody))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object, Object]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "appToken", null);
__decorate([
    (0, common_1.Post)("logout"),
    (0, common_1.HttpCode)(200),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Res)({ passthrough: true })),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "logout", null);
exports.AuthController = AuthController = __decorate([
    (0, common_1.Controller)("auth"),
    (0, access_1.Allow)("public"),
    __param(0, (0, common_1.Inject)(app_tokens_1.AUTH_CONFIG)),
    __param(1, (0, common_1.Inject)(workos_1.WORKOS)),
    __param(2, (0, common_1.Inject)(store_1.STORE)),
    __param(3, (0, common_1.Inject)(rate_limit_1.RateLimiter)),
    __param(4, (0, common_1.Inject)(sessions_service_1.SessionService)),
    __param(5, (0, common_1.Inject)(app_tokens_1.CLOCK)),
    __metadata("design:paramtypes", [Object, Object, Object, rate_limit_1.RateLimiter,
        sessions_service_1.SessionService, Function])
], AuthController);
//# sourceMappingURL=auth.controller.js.map