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
exports.CurrentCtx = exports.AccessGuard = exports.GUEST_ACTOR_ID = exports.Allow = exports.ACCESS = void 0;
/**
 * Who may call a route, checked on the server before every handler (rule 2). Same rules as the
 * old API's dispatcher (assertViewerAllowed), extended with the Phase 3 stages:
 *
 *   @Allow("member")   the default: a member with full access
 *   @Allow("guest")    readable without signing in (the old GUEST_READ_ROUTES). Anyone who isn't
 *                      a full member reads it as a guest: no personal view, no writes.
 *   @Allow("any")      like guest, and also open to under-13 accounts (GET /session: what stage am I at)
 *   @Allow("public")   no session needed or looked at (health, sign-in)
 *
 * The handler receives the request's context with @Ctx(): the workspace, the person (or the
 * guest actor) and their stage. Services derive everything from it, never from input.
 */
const common_1 = require("@nestjs/common");
const core_1 = require("@nestjs/core");
const api_error_1 = require("../common/api-error");
const app_tokens_1 = require("../app.tokens");
const viewer_1 = require("./viewer");
exports.ACCESS = "isc:access";
const Allow = (level) => (0, common_1.SetMetadata)(exports.ACCESS, level);
exports.Allow = Allow;
/** The old API's id for "nobody signed in" (GUEST_ACTOR_ID). Matches no row. */
exports.GUEST_ACTOR_ID = "guest";
/** Why someone can't use a members-only route yet. Codes as the old API, plus the new stages. */
function refusal(kind) {
    switch (kind) {
        case "guest":
            return new api_error_1.ApiError("SIGN_UP_REQUIRED", "Sign up or log in to do that.");
        case "onboarding":
            return new api_error_1.ApiError("ONBOARDING_REQUIRED", "Finish setting up your profile to do that.");
        case "needs_age":
            return new api_error_1.ApiError("AGE_REQUIRED", "Enter your date of birth first.");
        case "under_minimum_age":
            return new api_error_1.ApiError("UNDER_MINIMUM_AGE", "You need to be at least 13 to use iSchoolie.");
        case "locked":
            return new api_error_1.ApiError("GUARDIAN_CONSENT_REQUIRED", "A parent or guardian needs to give consent first.");
        default:
            return new api_error_1.ApiError("FORBIDDEN", "You can’t do that.");
    }
}
let AccessGuard = class AccessGuard {
    reflector;
    viewers;
    workspaceId;
    constructor(reflector, viewers, workspaceId) {
        this.reflector = reflector;
        this.viewers = viewers;
        this.workspaceId = workspaceId;
    }
    async canActivate(context) {
        const level = this.reflector.getAllAndOverride(exports.ACCESS, [context.getHandler(), context.getClass()]) ?? "member";
        if (level === "public")
            return true;
        const req = context.switchToHttp().getRequest();
        if (!this.viewers || !this.workspaceId)
            throw new api_error_1.ApiError("AUTH_NOT_CONFIGURED", "Sign-in isn't set up on this server.");
        const v = await this.viewers.resolve(req);
        const isMember = v.kind === "member";
        if (!isMember && (level === "member" || (level === "guest" && v.kind === "under_minimum_age")))
            throw refusal(v.kind);
        const profile = "profile" in v ? v.profile : null;
        req.ctx = {
            workspace: { id: this.workspaceId },
            actor: isMember && profile ? { id: profile.id, handle: profile.handle } : { id: exports.GUEST_ACTOR_ID, handle: "" },
            userId: isMember && profile ? profile.id : null,
            viewer: v.kind,
            member: isMember,
            session: v.kind === "guest" ? null : v.session,
            profile,
        };
        return true;
    }
};
exports.AccessGuard = AccessGuard;
exports.AccessGuard = AccessGuard = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, common_1.Inject)(core_1.Reflector)),
    __param(1, (0, common_1.Optional)()),
    __param(1, (0, common_1.Inject)(viewer_1.ViewerService)),
    __param(2, (0, common_1.Optional)()),
    __param(2, (0, common_1.Inject)(app_tokens_1.WORKSPACE_ID)),
    __metadata("design:paramtypes", [core_1.Reflector,
        viewer_1.ViewerService, String])
], AccessGuard);
/** The request's context (set by AccessGuard). */
exports.CurrentCtx = (0, common_1.createParamDecorator)((_, context) => {
    const ctx = context.switchToHttp().getRequest().ctx;
    if (!ctx)
        throw new Error("No request context: the route is public.");
    return ctx;
});
//# sourceMappingURL=access.js.map