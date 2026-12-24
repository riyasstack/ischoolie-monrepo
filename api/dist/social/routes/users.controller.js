"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.UserRoutes = void 0;
/** People: profiles, follows, requests, blocks, mutes, suggestions and account settings (old /users, /me routes). */
const common_1 = require("@nestjs/common");
const zod_1 = require("zod");
const schemas_1 = require("@ischoolie/shared/schemas");
const access_1 = require("../../auth/access");
const api_error_1 = require("../../common/api-error");
const zod_pipe_1 = require("../../common/zod.pipe");
const scope_1 = require("../scope");
const T = __importStar(require("../timelines"));
const U = __importStar(require("../users"));
const core_controller_1 = require("./core.controller");
const on = (req) => req.method === "PUT";
const timelineQ = core_controller_1.cursorQ.extend({ tab: zod_1.z.enum(["posts", "with_replies", "media", "likes"]).default("posts") });
const connectionsQ = core_controller_1.cursorQ.extend({ q: zod_1.z.string().max(50).optional() });
const TOGGLES = {
    notify: U.setProfileNotify,
    block: U.setBlock,
    mute: U.setMute,
};
let UserRoutes = class UserRoutes {
    r;
    constructor(r) {
        this.r = r;
    }
    profile(ctx, handle) {
        return this.r.run(ctx, (s) => U.getProfile(s, handle));
    }
    timeline(ctx, handle, q) {
        return this.r.run(ctx, (s) => T.profileTimeline(s, handle, q.tab, q.cursor));
    }
    followers(ctx, handle, q) {
        return this.r.run(ctx, (s) => U.connections(s, handle, "followers", q));
    }
    following(ctx, handle, q) {
        return this.r.run(ctx, (s) => U.connections(s, handle, "following", q));
    }
    follow(ctx, handle) {
        return this.r.run(ctx, (s) => U.follow(s, handle));
    }
    unfollow(ctx, handle) {
        return this.r.run(ctx, (s) => U.unfollow(s, handle));
    }
    toggleOn(ctx, req, handle, toggle) {
        return this.toggle(ctx, req, handle, toggle);
    }
    toggleOff(ctx, req, handle, toggle) {
        return this.toggle(ctx, req, handle, toggle);
    }
    toggle(ctx, req, handle, toggle) {
        const fn = TOGGLES[toggle];
        if (!fn)
            throw new api_error_1.ApiError("NOT_FOUND", "Unknown API route.");
        return this.r.run(ctx, (s) => fn(s, handle, on(req)));
    }
    followRequests(ctx) {
        return this.r.run(ctx, (s) => U.listFollowRequests(s));
    }
    accept(ctx, handle) {
        return this.r.run(ctx, (s) => U.respondToFollowRequest(s, handle, true));
    }
    reject(ctx, handle) {
        return this.r.run(ctx, (s) => U.respondToFollowRequest(s, handle, false));
    }
    suggestions(ctx, q) {
        return this.r.run(ctx, (s) => U.suggestions(s, q.limit));
    }
    mentions(ctx, q) {
        return this.r.run(ctx, (s) => U.mentionSuggestions(s, q.q));
    }
    updateProfile(ctx, body) {
        return this.r.run(ctx, (s) => U.updateProfile(s, body));
    }
    updateAccount(ctx, body) {
        return this.r.run(ctx, (s) => U.updateAccount(s, body));
    }
    blocked(ctx) {
        return this.r.run(ctx, (s) => U.blockedAccounts(s));
    }
    muted(ctx) {
        return this.r.run(ctx, (s) => U.mutedAccounts(s));
    }
};
exports.UserRoutes = UserRoutes;
__decorate([
    (0, common_1.Get)("users/:handle"),
    (0, access_1.Allow)("guest"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("handle")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], UserRoutes.prototype, "profile", null);
__decorate([
    (0, common_1.Get)("users/:handle/timeline"),
    (0, access_1.Allow)("guest"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("handle")),
    __param(2, (0, common_1.Query)(new zod_pipe_1.ZodPipe(timelineQ))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", void 0)
], UserRoutes.prototype, "timeline", null);
__decorate([
    (0, common_1.Get)("users/:handle/followers"),
    (0, access_1.Allow)("guest"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("handle")),
    __param(2, (0, common_1.Query)(new zod_pipe_1.ZodPipe(connectionsQ))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", void 0)
], UserRoutes.prototype, "followers", null);
__decorate([
    (0, common_1.Get)("users/:handle/following"),
    (0, access_1.Allow)("guest"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("handle")),
    __param(2, (0, common_1.Query)(new zod_pipe_1.ZodPipe(connectionsQ))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", void 0)
], UserRoutes.prototype, "following", null);
__decorate([
    (0, common_1.Put)("users/:handle/follow"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("handle")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], UserRoutes.prototype, "follow", null);
__decorate([
    (0, common_1.Delete)("users/:handle/follow"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("handle")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], UserRoutes.prototype, "unfollow", null);
__decorate([
    (0, common_1.Put)("users/:handle/:toggle"),
    (0, common_1.HttpCode)(200),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Req)()),
    __param(2, (0, common_1.Param)("handle")),
    __param(3, (0, common_1.Param)("toggle")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object, String, String]),
    __metadata("design:returntype", void 0)
], UserRoutes.prototype, "toggleOn", null);
__decorate([
    (0, common_1.Delete)("users/:handle/:toggle"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Req)()),
    __param(2, (0, common_1.Param)("handle")),
    __param(3, (0, common_1.Param)("toggle")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object, String, String]),
    __metadata("design:returntype", void 0)
], UserRoutes.prototype, "toggleOff", null);
__decorate([
    (0, common_1.Get)("follow-requests"),
    __param(0, (0, access_1.CurrentCtx)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], UserRoutes.prototype, "followRequests", null);
__decorate([
    (0, common_1.Post)("follow-requests/:handle/accept"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("handle")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], UserRoutes.prototype, "accept", null);
__decorate([
    (0, common_1.Post)("follow-requests/:handle/reject"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("handle")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], UserRoutes.prototype, "reject", null);
__decorate([
    (0, common_1.Get)("suggestions"),
    (0, access_1.Allow)("guest"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Query)(new zod_pipe_1.ZodPipe(zod_1.z.object({ limit: zod_1.z.coerce.number().int().min(1).max(30).default(3) })))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], UserRoutes.prototype, "suggestions", null);
__decorate([
    (0, common_1.Get)("mentions"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Query)(new zod_pipe_1.ZodPipe(zod_1.z.object({ q: zod_1.z.string().max(30).default("") })))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], UserRoutes.prototype, "mentions", null);
__decorate([
    (0, common_1.Patch)("me/profile"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Body)(new zod_pipe_1.ZodPipe(schemas_1.profileSchema))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], UserRoutes.prototype, "updateProfile", null);
__decorate([
    (0, common_1.Patch)("me/account"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Body)(new zod_pipe_1.ZodPipe(schemas_1.accountSchema))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], UserRoutes.prototype, "updateAccount", null);
__decorate([
    (0, common_1.Get)("me/blocked"),
    __param(0, (0, access_1.CurrentCtx)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], UserRoutes.prototype, "blocked", null);
__decorate([
    (0, common_1.Get)("me/muted"),
    __param(0, (0, access_1.CurrentCtx)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], UserRoutes.prototype, "muted", null);
exports.UserRoutes = UserRoutes = __decorate([
    (0, common_1.Controller)(),
    __param(0, (0, common_1.Inject)(scope_1.Runner)),
    __metadata("design:paramtypes", [scope_1.Runner])
], UserRoutes);
//# sourceMappingURL=users.controller.js.map