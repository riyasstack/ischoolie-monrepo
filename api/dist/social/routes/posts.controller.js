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
exports.PostRoutes = void 0;
/** Posts and bookmarks: the old API's /posts routes, same inputs and answers. */
const common_1 = require("@nestjs/common");
const zod_1 = require("zod");
const schemas_1 = require("@ischoolie/shared/schemas");
const access_1 = require("../../auth/access");
const api_error_1 = require("../../common/api-error");
const zod_pipe_1 = require("../../common/zod.pipe");
const scope_1 = require("../scope");
const P = __importStar(require("../posts"));
const core_controller_1 = require("./core.controller");
/** PUT turns a toggle on, DELETE turns it off (as the old API). */
const on = (req) => req.method === "PUT";
const detailQ = core_controller_1.cursorQ.extend({ hidden: zod_1.z.enum(["1", "0"]).optional() });
const TOGGLES = {
    like: P.setLike,
    repost: P.setRepost,
    bookmark: P.setBookmark,
    pin: P.setPinned,
    hide: P.setHiddenReply,
    "mute-conversation": P.setConversationMute,
};
let PostRoutes = class PostRoutes {
    r;
    constructor(r) {
        this.r = r;
    }
    create(ctx, body) {
        return this.r.run(ctx, (s) => P.createPost(s, body));
    }
    get(ctx, postId) {
        return this.r.run(ctx, (s) => P.getPost(s, postId));
    }
    detail(ctx, postId, q) {
        return this.r.run(ctx, (s) => P.postDetail(s, postId, { cursor: q.cursor, hidden: q.hidden === "1" }));
    }
    remove(ctx, postId) {
        return this.r.run(ctx, (s) => P.deletePost(s, postId));
    }
    toggleOn(ctx, req, postId, toggle) {
        return this.toggle(ctx, req, postId, toggle);
    }
    toggleOff(ctx, req, postId, toggle) {
        return this.toggle(ctx, req, postId, toggle);
    }
    toggle(ctx, req, postId, toggle) {
        const fn = TOGGLES[toggle];
        if (!fn)
            throw new api_error_1.ApiError("NOT_FOUND", "Unknown API route.");
        return this.r.run(ctx, (s) => fn(s, postId, on(req)));
    }
    vote(ctx, postId, body) {
        return this.r.run(ctx, (s) => P.vote(s, postId, body.optionId));
    }
    likes(ctx, postId, q) {
        return this.r.run(ctx, (s) => P.likedBy(s, postId, q.cursor));
    }
    reposts(ctx, postId, q) {
        return this.r.run(ctx, (s) => P.repostedBy(s, postId, q.cursor));
    }
    quotes(ctx, postId, q) {
        return this.r.run(ctx, (s) => P.quotesOf(s, postId, q.cursor));
    }
    activity(ctx, postId) {
        return this.r.run(ctx, (s) => P.postActivity(s, postId));
    }
    clearBookmarks(ctx) {
        return this.r.run(ctx, (s) => P.clearBookmarks(s));
    }
};
exports.PostRoutes = PostRoutes;
__decorate([
    (0, common_1.Post)("posts"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Body)(new zod_pipe_1.ZodPipe(schemas_1.createPostSchema))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], PostRoutes.prototype, "create", null);
__decorate([
    (0, common_1.Get)("posts/:id"),
    (0, access_1.Allow)("guest"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", core_controller_1.id)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], PostRoutes.prototype, "get", null);
__decorate([
    (0, common_1.Get)("posts/:id/detail"),
    (0, access_1.Allow)("guest"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", core_controller_1.id)),
    __param(2, (0, common_1.Query)(new zod_pipe_1.ZodPipe(detailQ))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", void 0)
], PostRoutes.prototype, "detail", null);
__decorate([
    (0, common_1.Delete)("posts/:id"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", core_controller_1.id)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], PostRoutes.prototype, "remove", null);
__decorate([
    (0, common_1.Put)("posts/:id/:toggle"),
    (0, common_1.HttpCode)(200),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Req)()),
    __param(2, (0, common_1.Param)("id", core_controller_1.id)),
    __param(3, (0, common_1.Param)("toggle")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object, String, String]),
    __metadata("design:returntype", void 0)
], PostRoutes.prototype, "toggleOn", null);
__decorate([
    (0, common_1.Delete)("posts/:id/:toggle"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Req)()),
    __param(2, (0, common_1.Param)("id", core_controller_1.id)),
    __param(3, (0, common_1.Param)("toggle")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object, String, String]),
    __metadata("design:returntype", void 0)
], PostRoutes.prototype, "toggleOff", null);
__decorate([
    (0, common_1.Post)("posts/:id/vote"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", core_controller_1.id)),
    __param(2, (0, common_1.Body)(new zod_pipe_1.ZodPipe(zod_1.z.object({ optionId: schemas_1.idSchema })))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", void 0)
], PostRoutes.prototype, "vote", null);
__decorate([
    (0, common_1.Get)("posts/:id/likes"),
    (0, access_1.Allow)("guest"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", core_controller_1.id)),
    __param(2, (0, common_1.Query)(new zod_pipe_1.ZodPipe(core_controller_1.cursorQ))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", void 0)
], PostRoutes.prototype, "likes", null);
__decorate([
    (0, common_1.Get)("posts/:id/reposts"),
    (0, access_1.Allow)("guest"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", core_controller_1.id)),
    __param(2, (0, common_1.Query)(new zod_pipe_1.ZodPipe(core_controller_1.cursorQ))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", void 0)
], PostRoutes.prototype, "reposts", null);
__decorate([
    (0, common_1.Get)("posts/:id/quotes"),
    (0, access_1.Allow)("guest"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", core_controller_1.id)),
    __param(2, (0, common_1.Query)(new zod_pipe_1.ZodPipe(core_controller_1.cursorQ))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", void 0)
], PostRoutes.prototype, "quotes", null);
__decorate([
    (0, common_1.Get)("posts/:id/activity"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", core_controller_1.id)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], PostRoutes.prototype, "activity", null);
__decorate([
    (0, common_1.Delete)("bookmarks"),
    __param(0, (0, access_1.CurrentCtx)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], PostRoutes.prototype, "clearBookmarks", null);
exports.PostRoutes = PostRoutes = __decorate([
    (0, common_1.Controller)(),
    __param(0, (0, common_1.Inject)(scope_1.Runner)),
    __metadata("design:paramtypes", [scope_1.Runner])
], PostRoutes);
//# sourceMappingURL=posts.controller.js.map