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
exports.ViewerService = exports.suspendedError = void 0;
exports.presentedToken = presentedToken;
/**
 * Who is making this request, decided on the server for every request (rule 2):
 *
 *   guest              no session
 *   onboarding         signed in with WorkOS, no profile yet
 *   needs_age          a profile from before age checks: must enter a date of birth first
 *   under_minimum_age  under 13: can only sign out
 *   locked             13-17 without a parent's or guardian's consent: can only ask for it
 *   member             full access
 *
 * An app sends its token as "Authorization: Bearer"; the web app has the session cookie. A token
 * only works for its own kind. A suspended profile's sessions all end, and the request is refused.
 */
const common_1 = require("@nestjs/common");
const drizzle_orm_1 = require("drizzle-orm");
const app_tokens_1 = require("../app.tokens");
const age_1 = require("../accounts/age");
const api_error_1 = require("../common/api-error");
const schema_1 = require("../db/schema");
const tx_1 = require("../db/tx");
const cookies_1 = require("./cookies");
const sessions_service_1 = require("./sessions.service");
/** The session token a request carries, and its kind. */
function presentedToken(req) {
    const bearer = (0, cookies_1.bearerToken)(req);
    if (bearer)
        return { token: bearer, kind: "app" };
    const cookie = (0, cookies_1.readCookie)(req, cookies_1.SESSION_COOKIE);
    return cookie ? { token: cookie, kind: "web" } : null;
}
const suspendedError = () => (0, api_error_1.forbidden)("ACCOUNT_SUSPENDED", "This account is suspended.");
exports.suspendedError = suspendedError;
let ViewerService = class ViewerService {
    db;
    workspaceId;
    now;
    sessions;
    constructor(db, workspaceId, now, sessions) {
        this.db = db;
        this.workspaceId = workspaceId;
        this.now = now;
        this.sessions = sessions;
    }
    async resolve(req) {
        const presented = presentedToken(req);
        if (!presented)
            return { kind: "guest" };
        const session = await this.sessions.resolve(presented.token, presented.kind);
        if (!session)
            throw (0, api_error_1.sessionEnded)();
        const { token } = presented;
        if (!session.userId)
            return { kind: "onboarding", session, token };
        const userId = session.userId;
        const facts = await (0, tx_1.withActor)(this.db, { workspaceId: this.workspaceId, userId }, async (tx) => {
            const [u] = await tx.select({ handle: schema_1.user.handle, displayName: schema_1.user.displayName, suspended: schema_1.user.suspended }).from(schema_1.user).where((0, drizzle_orm_1.eq)(schema_1.user.id, userId)).limit(1);
            const [p] = await tx.select({ birthDate: schema_1.accountPrivate.birthDate }).from(schema_1.accountPrivate).where((0, drizzle_orm_1.eq)(schema_1.accountPrivate.userId, userId)).limit(1);
            const [c] = await tx
                .select({ granted: schema_1.accountConsent.granted })
                .from(schema_1.accountConsent)
                .where((0, drizzle_orm_1.eq)(schema_1.accountConsent.childId, userId))
                .orderBy((0, drizzle_orm_1.desc)(schema_1.accountConsent.createdAt), (0, drizzle_orm_1.desc)(schema_1.accountConsent.id))
                .limit(1);
            if (u?.suspended)
                await tx.delete(schema_1.apiSession).where((0, drizzle_orm_1.eq)(schema_1.apiSession.userId, userId));
            return { u, p, c };
        });
        if (!facts.u)
            throw (0, api_error_1.sessionEnded)();
        if (facts.u.suspended)
            throw (0, exports.suspendedError)();
        const age = facts.p ? (0, age_1.ageOn)(facts.p.birthDate, this.now()) : null;
        const profile = { id: userId, handle: facts.u.handle, displayName: facts.u.displayName, age };
        const kind = age === null ? "needs_age" : age < age_1.MINIMUM_AGE ? "under_minimum_age" : age < age_1.ADULT_AGE && !facts.c?.granted ? "locked" : "member";
        return { kind, session, token, profile };
    }
    /** Anyone signed in (any stage). */
    async signedIn(req) {
        const v = await this.resolve(req);
        if (v.kind === "guest")
            throw (0, api_error_1.signInRequired)();
        return v;
    }
    /** Signed in at exactly one of these stages. */
    async require(req, ...kinds) {
        const v = await this.resolve(req);
        if (v.kind === "guest")
            throw (0, api_error_1.signInRequired)();
        if (!kinds.includes(v.kind))
            throw stageError(v.kind);
        return v;
    }
    /** Full access. */
    member(req) {
        return this.require(req, "member");
    }
};
exports.ViewerService = ViewerService;
exports.ViewerService = ViewerService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, common_1.Inject)(app_tokens_1.DB)),
    __param(1, (0, common_1.Inject)(app_tokens_1.WORKSPACE_ID)),
    __param(2, (0, common_1.Inject)(app_tokens_1.CLOCK)),
    __param(3, (0, common_1.Inject)(sessions_service_1.SessionService)),
    __metadata("design:paramtypes", [Object, String, Function, sessions_service_1.SessionService])
], ViewerService);
/** Why someone at this stage can't do something yet (the app uses the code to show the right screen). */
function stageError(kind) {
    switch (kind) {
        case "onboarding":
            return (0, api_error_1.forbidden)("ONBOARDING_REQUIRED", "Finish setting up your profile to do that.");
        case "needs_age":
            return (0, api_error_1.forbidden)("AGE_REQUIRED", "Enter your date of birth first.");
        case "under_minimum_age":
            return (0, api_error_1.forbidden)("UNDER_MINIMUM_AGE", `You need to be at least ${age_1.MINIMUM_AGE} to use iSchoolie.`);
        case "locked":
            return (0, api_error_1.forbidden)("GUARDIAN_CONSENT_REQUIRED", "A parent or guardian needs to give consent first.");
        default:
            return (0, api_error_1.forbidden)("NOT_ALLOWED", "You can't do that.");
    }
}
//# sourceMappingURL=viewer.js.map