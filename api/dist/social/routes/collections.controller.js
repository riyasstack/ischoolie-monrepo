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
exports.CollectionRoutes = void 0;
/** Lists (circles), topics (interests), moments (stories), drafts and scheduled posts: the old API's routes. */
const common_1 = require("@nestjs/common");
const zod_1 = require("zod");
const schemas_1 = require("@ischoolie/shared/schemas");
const access_1 = require("../../auth/access");
const api_error_1 = require("../../common/api-error");
const zod_pipe_1 = require("../../common/zod.pipe");
const scope_1 = require("../scope");
const C = __importStar(require("../collections"));
const K = __importStar(require("../compose"));
const T = __importStar(require("../timelines"));
const core_controller_1 = require("./core.controller");
const on = (req) => req.method === "PUT";
let CollectionRoutes = class CollectionRoutes {
    r;
    constructor(r) {
        this.r = r;
    }
    // ------------------------------------------------------------------ lists
    lists(ctx) {
        return this.r.run(ctx, (s) => C.myLists(s));
    }
    createList(ctx, body) {
        return this.r.run(ctx, (s) => C.createList(s, body));
    }
    getList(ctx, listId) {
        return this.r.run(ctx, (s) => C.getList(s, listId));
    }
    updateList(ctx, listId, body) {
        return this.r.run(ctx, (s) => C.updateList(s, listId, body));
    }
    deleteList(ctx, listId) {
        return this.r.run(ctx, (s) => C.deleteList(s, listId));
    }
    listTimeline(ctx, listId, q) {
        return this.r.run(ctx, (s) => T.listTimeline(s, listId, q.cursor));
    }
    members(ctx, listId) {
        return this.r.run(ctx, (s) => C.listPeople(s, listId, "members"));
    }
    followers(ctx, listId) {
        return this.r.run(ctx, (s) => C.listPeople(s, listId, "followers"));
    }
    addMember(ctx, req, listId, handle) {
        return this.r.run(ctx, (s) => C.setListMember(s, listId, handle, on(req)));
    }
    removeMember(ctx, req, listId, handle) {
        return this.r.run(ctx, (s) => C.setListMember(s, listId, handle, on(req)));
    }
    listToggleOn(ctx, req, listId, toggle) {
        return this.listToggle(ctx, req, listId, toggle);
    }
    listToggleOff(ctx, req, listId, toggle) {
        return this.listToggle(ctx, req, listId, toggle);
    }
    listToggle(ctx, req, listId, toggle) {
        const fns = { subscription: C.setListSubscription, pin: C.setListPin };
        const fn = fns[toggle];
        if (!fn)
            throw new api_error_1.ApiError("NOT_FOUND", "Unknown API route.");
        return this.r.run(ctx, (s) => fn(s, listId, on(req)));
    }
    ownedBy(ctx, handle) {
        return this.r.run(ctx, (s) => C.listsOwnedBy(s, handle));
    }
    containing(ctx, handle) {
        return this.r.run(ctx, (s) => C.listsContaining(s, handle));
    }
    membership(ctx, handle) {
        return this.r.run(ctx, (s) => C.membershipFor(s, handle));
    }
    // ------------------------------------------------------------------ topics
    topics(ctx) {
        return this.r.run(ctx, (s) => C.topics(s));
    }
    topic(ctx, slug) {
        return this.r.run(ctx, (s) => C.getTopic(s, slug));
    }
    topicTimeline(ctx, slug, q) {
        return this.r.run(ctx, (s) => T.topicTimeline(s, slug, q.cursor));
    }
    followTopic(ctx, slug) {
        return this.r.run(ctx, (s) => C.setTopicFollow(s, slug, true));
    }
    unfollowTopic(ctx, slug) {
        return this.r.run(ctx, (s) => C.setTopicFollow(s, slug, false));
    }
    // ------------------------------------------------------------------ moments
    moments(ctx) {
        return this.r.run(ctx, (s) => C.moments(s));
    }
    createMoment(ctx, body) {
        return this.r.run(ctx, (s) => C.createMoment(s, body));
    }
    moment(ctx, mid) {
        return this.r.run(ctx, (s) => C.getMoment(s, mid));
    }
    updateMoment(ctx, mid, body) {
        return this.r.run(ctx, (s) => C.updateMoment(s, mid, body));
    }
    deleteMoment(ctx, mid) {
        return this.r.run(ctx, (s) => C.deleteMoment(s, mid));
    }
    publish(ctx, mid, body) {
        return this.r.run(ctx, (s) => C.publishMoment(s, mid, body.publish));
    }
    // ------------------------------------------------------------------ drafts & scheduled
    drafts(ctx) {
        return this.r.run(ctx, (s) => K.listDrafts(s));
    }
    newDraft(ctx, body) {
        return this.r.run(ctx, (s) => K.saveDraft(s, null, body.payload));
    }
    saveDraft(ctx, did, body) {
        return this.r.run(ctx, (s) => K.saveDraft(s, did, body.payload));
    }
    deleteDraft(ctx, did) {
        return this.r.run(ctx, (s) => K.deleteDraft(s, did));
    }
    scheduled(ctx) {
        return this.r.run(ctx, (s) => K.listScheduled(s));
    }
    schedule(ctx, body) {
        return this.r.run(ctx, (s) => K.schedulePost(s, body));
    }
    reschedule(ctx, sid, body) {
        return this.r.run(ctx, (s) => K.updateScheduled(s, sid, body));
    }
    cancel(ctx, sid) {
        return this.r.run(ctx, (s) => K.cancelScheduled(s, sid));
    }
    validate(_body) {
        return { ok: true };
    }
};
exports.CollectionRoutes = CollectionRoutes;
__decorate([
    (0, common_1.Get)("lists"),
    __param(0, (0, access_1.CurrentCtx)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], CollectionRoutes.prototype, "lists", null);
__decorate([
    (0, common_1.Post)("lists"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Body)(new zod_pipe_1.ZodPipe(schemas_1.listSchema))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], CollectionRoutes.prototype, "createList", null);
__decorate([
    (0, common_1.Get)("lists/:id"),
    (0, access_1.Allow)("guest"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", core_controller_1.id)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], CollectionRoutes.prototype, "getList", null);
__decorate([
    (0, common_1.Patch)("lists/:id"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", core_controller_1.id)),
    __param(2, (0, common_1.Body)(new zod_pipe_1.ZodPipe(schemas_1.listSchema))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", void 0)
], CollectionRoutes.prototype, "updateList", null);
__decorate([
    (0, common_1.Delete)("lists/:id"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", core_controller_1.id)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], CollectionRoutes.prototype, "deleteList", null);
__decorate([
    (0, common_1.Get)("lists/:id/timeline"),
    (0, access_1.Allow)("guest"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", core_controller_1.id)),
    __param(2, (0, common_1.Query)(new zod_pipe_1.ZodPipe(core_controller_1.cursorQ))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", void 0)
], CollectionRoutes.prototype, "listTimeline", null);
__decorate([
    (0, common_1.Get)("lists/:id/members"),
    (0, access_1.Allow)("guest"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", core_controller_1.id)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], CollectionRoutes.prototype, "members", null);
__decorate([
    (0, common_1.Get)("lists/:id/followers"),
    (0, access_1.Allow)("guest"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", core_controller_1.id)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], CollectionRoutes.prototype, "followers", null);
__decorate([
    (0, common_1.Put)("lists/:id/members/:handle"),
    (0, common_1.HttpCode)(200),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Req)()),
    __param(2, (0, common_1.Param)("id", core_controller_1.id)),
    __param(3, (0, common_1.Param)("handle")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object, String, String]),
    __metadata("design:returntype", void 0)
], CollectionRoutes.prototype, "addMember", null);
__decorate([
    (0, common_1.Delete)("lists/:id/members/:handle"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Req)()),
    __param(2, (0, common_1.Param)("id", core_controller_1.id)),
    __param(3, (0, common_1.Param)("handle")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object, String, String]),
    __metadata("design:returntype", void 0)
], CollectionRoutes.prototype, "removeMember", null);
__decorate([
    (0, common_1.Put)("lists/:id/:toggle"),
    (0, common_1.HttpCode)(200),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Req)()),
    __param(2, (0, common_1.Param)("id", core_controller_1.id)),
    __param(3, (0, common_1.Param)("toggle")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object, String, String]),
    __metadata("design:returntype", void 0)
], CollectionRoutes.prototype, "listToggleOn", null);
__decorate([
    (0, common_1.Delete)("lists/:id/:toggle"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Req)()),
    __param(2, (0, common_1.Param)("id", core_controller_1.id)),
    __param(3, (0, common_1.Param)("toggle")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object, String, String]),
    __metadata("design:returntype", void 0)
], CollectionRoutes.prototype, "listToggleOff", null);
__decorate([
    (0, common_1.Get)("users/:handle/lists"),
    (0, access_1.Allow)("guest"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("handle")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], CollectionRoutes.prototype, "ownedBy", null);
__decorate([
    (0, common_1.Get)("users/:handle/memberships"),
    (0, access_1.Allow)("guest"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("handle")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], CollectionRoutes.prototype, "containing", null);
__decorate([
    (0, common_1.Get)("users/:handle/list-membership"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("handle")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], CollectionRoutes.prototype, "membership", null);
__decorate([
    (0, common_1.Get)("topics"),
    (0, access_1.Allow)("guest"),
    __param(0, (0, access_1.CurrentCtx)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], CollectionRoutes.prototype, "topics", null);
__decorate([
    (0, common_1.Get)("topics/:slug"),
    (0, access_1.Allow)("guest"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("slug")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], CollectionRoutes.prototype, "topic", null);
__decorate([
    (0, common_1.Get)("topics/:slug/timeline"),
    (0, access_1.Allow)("guest"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("slug")),
    __param(2, (0, common_1.Query)(new zod_pipe_1.ZodPipe(core_controller_1.cursorQ))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", void 0)
], CollectionRoutes.prototype, "topicTimeline", null);
__decorate([
    (0, common_1.Put)("topics/:slug/follow"),
    (0, common_1.HttpCode)(200),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("slug")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], CollectionRoutes.prototype, "followTopic", null);
__decorate([
    (0, common_1.Delete)("topics/:slug/follow"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("slug")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], CollectionRoutes.prototype, "unfollowTopic", null);
__decorate([
    (0, common_1.Get)("moments"),
    (0, access_1.Allow)("guest"),
    __param(0, (0, access_1.CurrentCtx)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], CollectionRoutes.prototype, "moments", null);
__decorate([
    (0, common_1.Post)("moments"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Body)(new zod_pipe_1.ZodPipe(schemas_1.momentSchema))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], CollectionRoutes.prototype, "createMoment", null);
__decorate([
    (0, common_1.Get)("moments/:id"),
    (0, access_1.Allow)("guest"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", core_controller_1.id)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], CollectionRoutes.prototype, "moment", null);
__decorate([
    (0, common_1.Patch)("moments/:id"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", core_controller_1.id)),
    __param(2, (0, common_1.Body)(new zod_pipe_1.ZodPipe(schemas_1.momentSchema))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", void 0)
], CollectionRoutes.prototype, "updateMoment", null);
__decorate([
    (0, common_1.Delete)("moments/:id"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", core_controller_1.id)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], CollectionRoutes.prototype, "deleteMoment", null);
__decorate([
    (0, common_1.Post)("moments/:id/publish"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", core_controller_1.id)),
    __param(2, (0, common_1.Body)(new zod_pipe_1.ZodPipe(zod_1.z.object({ publish: zod_1.z.boolean() })))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", void 0)
], CollectionRoutes.prototype, "publish", null);
__decorate([
    (0, common_1.Get)("drafts"),
    __param(0, (0, access_1.CurrentCtx)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], CollectionRoutes.prototype, "drafts", null);
__decorate([
    (0, common_1.Post)("drafts"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Body)(new zod_pipe_1.ZodPipe(schemas_1.draftSchema))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], CollectionRoutes.prototype, "newDraft", null);
__decorate([
    (0, common_1.Put)("drafts/:id"),
    (0, common_1.HttpCode)(200),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", core_controller_1.id)),
    __param(2, (0, common_1.Body)(new zod_pipe_1.ZodPipe(schemas_1.draftSchema))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", void 0)
], CollectionRoutes.prototype, "saveDraft", null);
__decorate([
    (0, common_1.Delete)("drafts/:id"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", core_controller_1.id)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], CollectionRoutes.prototype, "deleteDraft", null);
__decorate([
    (0, common_1.Get)("scheduled"),
    __param(0, (0, access_1.CurrentCtx)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], CollectionRoutes.prototype, "scheduled", null);
__decorate([
    (0, common_1.Post)("scheduled"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Body)(new zod_pipe_1.ZodPipe(schemas_1.scheduleSchema))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], CollectionRoutes.prototype, "schedule", null);
__decorate([
    (0, common_1.Put)("scheduled/:id"),
    (0, common_1.HttpCode)(200),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", core_controller_1.id)),
    __param(2, (0, common_1.Body)(new zod_pipe_1.ZodPipe(schemas_1.scheduleSchema))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", void 0)
], CollectionRoutes.prototype, "reschedule", null);
__decorate([
    (0, common_1.Delete)("scheduled/:id"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", core_controller_1.id)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], CollectionRoutes.prototype, "cancel", null);
__decorate([
    (0, common_1.Post)("compose/validate"),
    __param(0, (0, common_1.Body)(new zod_pipe_1.ZodPipe(schemas_1.composeSchema))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], CollectionRoutes.prototype, "validate", null);
exports.CollectionRoutes = CollectionRoutes = __decorate([
    (0, common_1.Controller)(),
    __param(0, (0, common_1.Inject)(scope_1.Runner)),
    __metadata("design:paramtypes", [scope_1.Runner])
], CollectionRoutes);
//# sourceMappingURL=collections.controller.js.map