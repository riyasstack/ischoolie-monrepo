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
exports.MessageRoutes = exports.SearchRoutes = void 0;
/** Search, explore and direct messages: the old API's /search, /explore, /conversations, /messages, /dm routes. */
const common_1 = require("@nestjs/common");
const zod_1 = require("zod");
const schemas_1 = require("@ischoolie/shared/schemas");
const access_1 = require("../../auth/access");
const zod_pipe_1 = require("../../common/zod.pipe");
const scope_1 = require("../scope");
const M = __importStar(require("../messages"));
const Q = __importStar(require("../search"));
const core_controller_1 = require("./core.controller");
const searchQ = core_controller_1.cursorQ.extend({ q: zod_1.z.string().max(500).default(""), f: zod_1.z.enum(["top", "live", "user", "image", "video"]).default("top") });
const savedBody = zod_1.z.object({ query: zod_1.z.string().max(200) });
const handleList = zod_1.z.object({ handles: zod_1.z.array(zod_1.z.string().min(1).max(30)).min(1).max(50), name: zod_1.z.string().max(50).nullable().optional() });
const conversationPatch = zod_1.z.object({ name: zod_1.z.string().max(200).nullable().optional(), muted: zod_1.z.boolean().optional(), draft: zod_1.z.string().max(20000).optional() });
const messagesQ = zod_1.z.object({ before: zod_1.z.string().datetime().optional(), after: zod_1.z.string().datetime().optional() });
let SearchRoutes = class SearchRoutes {
    r;
    constructor(r) {
        this.r = r;
    }
    search(ctx, q) {
        return this.r.run(ctx, async (s) => {
            if (!q.cursor && q.q.trim() && ctx.member)
                await Q.recordRecentSearch(s, q.q);
            if (q.f === "user")
                return Q.searchPeople(s, q.q, q.cursor);
            return Q.searchPosts(s, q.q, q.f, q.cursor);
        });
    }
    typeahead(ctx, q) {
        return this.r.run(ctx, (s) => Q.typeahead(s, q.q));
    }
    history(ctx) {
        return this.r.run(ctx, (s) => Q.searchHistory(s));
    }
    clearHistory(ctx) {
        return this.r.run(ctx, (s) => Q.clearRecentSearches(s));
    }
    clearOne(ctx, searchId) {
        return this.r.run(ctx, (s) => Q.clearRecentSearches(s, searchId));
    }
    save(ctx, body) {
        return this.r.run(ctx, (s) => Q.saveSearch(s, body.query, true));
    }
    unsave(ctx, body) {
        return this.r.run(ctx, (s) => Q.saveSearch(s, body.query, false));
    }
    trends(ctx, q) {
        return this.r.run(ctx, (s) => Q.trends(s, q.category));
    }
};
exports.SearchRoutes = SearchRoutes;
__decorate([
    (0, common_1.Get)("search"),
    (0, access_1.Allow)("guest"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Query)(new zod_pipe_1.ZodPipe(searchQ))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], SearchRoutes.prototype, "search", null);
__decorate([
    (0, common_1.Get)("search/typeahead"),
    (0, access_1.Allow)("guest"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Query)(new zod_pipe_1.ZodPipe(zod_1.z.object({ q: zod_1.z.string().max(100).default("") })))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], SearchRoutes.prototype, "typeahead", null);
__decorate([
    (0, common_1.Get)("search/history"),
    __param(0, (0, access_1.CurrentCtx)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], SearchRoutes.prototype, "history", null);
__decorate([
    (0, common_1.Delete)("search/history"),
    __param(0, (0, access_1.CurrentCtx)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], SearchRoutes.prototype, "clearHistory", null);
__decorate([
    (0, common_1.Delete)("search/history/:id"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", core_controller_1.id)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], SearchRoutes.prototype, "clearOne", null);
__decorate([
    (0, common_1.Put)("search/saved"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Body)(new zod_pipe_1.ZodPipe(savedBody))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], SearchRoutes.prototype, "save", null);
__decorate([
    (0, common_1.Delete)("search/saved"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Body)(new zod_pipe_1.ZodPipe(savedBody))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], SearchRoutes.prototype, "unsave", null);
__decorate([
    (0, common_1.Get)("explore/trends"),
    (0, access_1.Allow)("guest"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Query)(new zod_pipe_1.ZodPipe(zod_1.z.object({ category: zod_1.z.string().max(40).optional() })))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], SearchRoutes.prototype, "trends", null);
exports.SearchRoutes = SearchRoutes = __decorate([
    (0, common_1.Controller)(),
    __param(0, (0, common_1.Inject)(scope_1.Runner)),
    __metadata("design:paramtypes", [scope_1.Runner])
], SearchRoutes);
let MessageRoutes = class MessageRoutes {
    r;
    constructor(r) {
        this.r = r;
    }
    list(ctx, q) {
        return this.r.run(ctx, (s) => M.listConversations(s, q.box));
    }
    start(ctx, body) {
        return this.r.run(ctx, (s) => M.startConversation(s, body.handles, body.name));
    }
    get(ctx, cid) {
        return this.r.run(ctx, (s) => M.conversationDTO(s, cid));
    }
    update(ctx, cid, body) {
        return this.r.run(ctx, (s) => M.updateConversation(s, cid, body));
    }
    leave(ctx, cid) {
        return this.r.run(ctx, (s) => M.leaveConversation(s, cid));
    }
    messages(ctx, cid, q) {
        return this.r.run(ctx, (s) => M.listMessages(s, cid, q));
    }
    send(ctx, cid, body) {
        return this.r.run(ctx, (s) => M.sendMessage(s, cid, body));
    }
    read(ctx, cid) {
        return this.r.run(ctx, (s) => M.markRead(s, cid));
    }
    typing(ctx, cid) {
        return this.r.run(ctx, (s) => M.typing(s, cid));
    }
    respond(ctx, cid, body) {
        return this.r.run(ctx, (s) => M.respondToRequest(s, cid, body.action));
    }
    addMembers(ctx, cid, body) {
        return this.r.run(ctx, (s) => M.addMembers(s, cid, body.handles));
    }
    removeMember(ctx, cid, handle) {
        return this.r.run(ctx, (s) => M.removeMember(s, cid, handle));
    }
    media(ctx, cid) {
        return this.r.run(ctx, (s) => M.sharedMedia(s, cid));
    }
    hide(ctx, mid) {
        return this.r.run(ctx, (s) => M.hideMessageForMe(s, mid));
    }
    react(ctx, mid, body) {
        return this.r.run(ctx, (s) => M.setReaction(s, mid, body.emoji));
    }
    recipients(ctx, q) {
        return this.r.run(ctx, (s) => M.searchRecipients(s, q.q));
    }
};
exports.MessageRoutes = MessageRoutes;
__decorate([
    (0, common_1.Get)("conversations"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Query)(new zod_pipe_1.ZodPipe(zod_1.z.object({ box: zod_1.z.enum(["inbox", "requests"]).default("inbox") })))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], MessageRoutes.prototype, "list", null);
__decorate([
    (0, common_1.Post)("conversations"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Body)(new zod_pipe_1.ZodPipe(handleList))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], MessageRoutes.prototype, "start", null);
__decorate([
    (0, common_1.Get)("conversations/:id"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", core_controller_1.id)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], MessageRoutes.prototype, "get", null);
__decorate([
    (0, common_1.Patch)("conversations/:id"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", core_controller_1.id)),
    __param(2, (0, common_1.Body)(new zod_pipe_1.ZodPipe(conversationPatch))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", void 0)
], MessageRoutes.prototype, "update", null);
__decorate([
    (0, common_1.Delete)("conversations/:id"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", core_controller_1.id)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], MessageRoutes.prototype, "leave", null);
__decorate([
    (0, common_1.Get)("conversations/:id/messages"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", core_controller_1.id)),
    __param(2, (0, common_1.Query)(new zod_pipe_1.ZodPipe(messagesQ))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", void 0)
], MessageRoutes.prototype, "messages", null);
__decorate([
    (0, common_1.Post)("conversations/:id/messages"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", core_controller_1.id)),
    __param(2, (0, common_1.Body)(new zod_pipe_1.ZodPipe(schemas_1.messageSchema))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", void 0)
], MessageRoutes.prototype, "send", null);
__decorate([
    (0, common_1.Post)("conversations/:id/read"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", core_controller_1.id)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], MessageRoutes.prototype, "read", null);
__decorate([
    (0, common_1.Post)("conversations/:id/typing"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", core_controller_1.id)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], MessageRoutes.prototype, "typing", null);
__decorate([
    (0, common_1.Post)("conversations/:id/request"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", core_controller_1.id)),
    __param(2, (0, common_1.Body)(new zod_pipe_1.ZodPipe(zod_1.z.object({ action: zod_1.z.enum(["accept", "delete"]) })))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", void 0)
], MessageRoutes.prototype, "respond", null);
__decorate([
    (0, common_1.Post)("conversations/:id/members"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", core_controller_1.id)),
    __param(2, (0, common_1.Body)(new zod_pipe_1.ZodPipe(handleList))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", void 0)
], MessageRoutes.prototype, "addMembers", null);
__decorate([
    (0, common_1.Delete)("conversations/:id/members/:handle"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", core_controller_1.id)),
    __param(2, (0, common_1.Param)("handle")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String]),
    __metadata("design:returntype", void 0)
], MessageRoutes.prototype, "removeMember", null);
__decorate([
    (0, common_1.Get)("conversations/:id/media"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", core_controller_1.id)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], MessageRoutes.prototype, "media", null);
__decorate([
    (0, common_1.Delete)("messages/:id"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", core_controller_1.id)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], MessageRoutes.prototype, "hide", null);
__decorate([
    (0, common_1.Put)("messages/:id/reaction"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", core_controller_1.id)),
    __param(2, (0, common_1.Body)(new zod_pipe_1.ZodPipe(zod_1.z.object({ emoji: zod_1.z.string().max(16).nullable() })))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", void 0)
], MessageRoutes.prototype, "react", null);
__decorate([
    (0, common_1.Get)("dm/recipients"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Query)(new zod_pipe_1.ZodPipe(zod_1.z.object({ q: zod_1.z.string().max(50).default("") })))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], MessageRoutes.prototype, "recipients", null);
exports.MessageRoutes = MessageRoutes = __decorate([
    (0, common_1.Controller)(),
    __param(0, (0, common_1.Inject)(scope_1.Runner)),
    __metadata("design:paramtypes", [scope_1.Runner])
], MessageRoutes);
//# sourceMappingURL=search-messages.controller.js.map