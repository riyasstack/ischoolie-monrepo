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
exports.CoreRoutes = exports.id = exports.cursorQ = void 0;
/**
 * Session, badges, timelines, notifications, preferences, muted words and reports: the old API's
 * routes (web/src/server/api/routes.ts) at the same paths under /v1, same inputs and answers.
 * One is new: GET /v1/timeline/feed, the automatic feed the app shows (social/feed.ts).
 */
const common_1 = require("@nestjs/common");
const zod_1 = require("zod");
const schemas_1 = require("@ischoolie/shared/schemas");
const access_1 = require("../../auth/access");
const zod_pipe_1 = require("../../common/zod.pipe");
const scope_1 = require("../scope");
const A = __importStar(require("../account"));
const N = __importStar(require("../notifications"));
const T = __importStar(require("../timelines"));
const feed_1 = require("../feed");
exports.cursorQ = zod_1.z.object({ cursor: zod_1.z.string().max(500).optional() });
exports.id = new zod_pipe_1.ZodPipe(schemas_1.idSchema);
let CoreRoutes = class CoreRoutes {
    r;
    constructor(r) {
        this.r = r;
    }
    // ------------------------------------------------------------------ session
    session(ctx) {
        return this.r.run(ctx, (s) => A.getSession(s));
    }
    badges(ctx) {
        return this.r.run(ctx, (s) => A.badges(s));
    }
    // ------------------------------------------------------------------ timelines
    /** The one automatic feed (new: the old site had only Home and Latest). */
    feed(ctx, q) {
        return this.r.run(ctx, (s) => (0, feed_1.feedTimeline)(s, q.cursor));
    }
    home(ctx, q) {
        return this.r.run(ctx, (s) => T.homeTimeline(s, q.cursor));
    }
    latest(ctx, q) {
        return this.r.run(ctx, (s) => T.latestTimeline(s, q.cursor));
    }
    newPosts(ctx, q) {
        return this.r.run(ctx, (s) => T.newPostsSince(s, q.since));
    }
    bookmarks(ctx, q) {
        return this.r.run(ctx, (s) => T.bookmarksTimeline(s, q.cursor));
    }
    // ------------------------------------------------------------------ me
    preferences(ctx) {
        return this.r.run(ctx, (s) => A.getPreferences(s));
    }
    updatePreferences(ctx, body) {
        return this.r.run(ctx, (s) => A.updatePreferences(s, body));
    }
    mutedWords(ctx) {
        return this.r.run(ctx, (s) => A.listMutedWords(s));
    }
    addMutedWord(ctx, body) {
        return this.r.run(ctx, (s) => A.addMutedWord(s, body));
    }
    removeMutedWord(ctx, wordId) {
        return this.r.run(ctx, (s) => A.removeMutedWord(s, wordId));
    }
    reports(ctx) {
        return this.r.run(ctx, (s) => A.myReports(s));
    }
    report(ctx, body) {
        return this.r.run(ctx, (s) => A.createReport(s, body));
    }
    // ------------------------------------------------------------------ notifications
    notifications(ctx, q) {
        return this.r.run(ctx, (s) => N.listNotifications(s, { tab: q.tab, cursor: q.cursor }));
    }
    read(ctx, body) {
        return this.r.run(ctx, async (s) => {
            await N.markNotificationsRead(s, body.upTo);
            return A.badges(s);
        });
    }
};
exports.CoreRoutes = CoreRoutes;
__decorate([
    (0, common_1.Get)("session"),
    (0, access_1.Allow)("any"),
    __param(0, (0, access_1.CurrentCtx)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], CoreRoutes.prototype, "session", null);
__decorate([
    (0, common_1.Get)("session/badges"),
    (0, access_1.Allow)("guest"),
    __param(0, (0, access_1.CurrentCtx)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], CoreRoutes.prototype, "badges", null);
__decorate([
    (0, common_1.Get)("timeline/feed"),
    (0, access_1.Allow)("guest"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Query)(new zod_pipe_1.ZodPipe(exports.cursorQ))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], CoreRoutes.prototype, "feed", null);
__decorate([
    (0, common_1.Get)("timeline/home"),
    (0, access_1.Allow)("guest"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Query)(new zod_pipe_1.ZodPipe(exports.cursorQ))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], CoreRoutes.prototype, "home", null);
__decorate([
    (0, common_1.Get)("timeline/latest"),
    (0, access_1.Allow)("guest"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Query)(new zod_pipe_1.ZodPipe(exports.cursorQ))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], CoreRoutes.prototype, "latest", null);
__decorate([
    (0, common_1.Get)("timeline/new"),
    (0, access_1.Allow)("guest"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Query)(new zod_pipe_1.ZodPipe(zod_1.z.object({ since: zod_1.z.string().max(40) })))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], CoreRoutes.prototype, "newPosts", null);
__decorate([
    (0, common_1.Get)("bookmarks"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Query)(new zod_pipe_1.ZodPipe(exports.cursorQ))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], CoreRoutes.prototype, "bookmarks", null);
__decorate([
    (0, common_1.Get)("me/preferences"),
    (0, access_1.Allow)("guest"),
    __param(0, (0, access_1.CurrentCtx)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], CoreRoutes.prototype, "preferences", null);
__decorate([
    (0, common_1.Patch)("me/preferences"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Body)(new zod_pipe_1.ZodPipe(schemas_1.preferencesSchema))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], CoreRoutes.prototype, "updatePreferences", null);
__decorate([
    (0, common_1.Get)("me/muted-words"),
    __param(0, (0, access_1.CurrentCtx)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], CoreRoutes.prototype, "mutedWords", null);
__decorate([
    (0, common_1.Post)("me/muted-words"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Body)(new zod_pipe_1.ZodPipe(schemas_1.mutedWordSchema))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], CoreRoutes.prototype, "addMutedWord", null);
__decorate([
    (0, common_1.Delete)("me/muted-words/:id"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", exports.id)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], CoreRoutes.prototype, "removeMutedWord", null);
__decorate([
    (0, common_1.Get)("me/reports"),
    __param(0, (0, access_1.CurrentCtx)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], CoreRoutes.prototype, "reports", null);
__decorate([
    (0, common_1.Post)("reports"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Body)(new zod_pipe_1.ZodPipe(schemas_1.reportSchema))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], CoreRoutes.prototype, "report", null);
__decorate([
    (0, common_1.Get)("notifications"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Query)(new zod_pipe_1.ZodPipe(exports.cursorQ.extend({ tab: zod_1.z.enum(["all", "mentions"]).default("all") })))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], CoreRoutes.prototype, "notifications", null);
__decorate([
    (0, common_1.Post)("notifications/read"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Body)(new zod_pipe_1.ZodPipe(zod_1.z.object({ upTo: zod_1.z.string().datetime().optional() })))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], CoreRoutes.prototype, "read", null);
exports.CoreRoutes = CoreRoutes = __decorate([
    (0, common_1.Controller)(),
    __param(0, (0, common_1.Inject)(scope_1.Runner)),
    __metadata("design:paramtypes", [scope_1.Runner])
], CoreRoutes);
//# sourceMappingURL=core.controller.js.map