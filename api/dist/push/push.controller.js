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
exports.PushRoutes = void 0;
/**
 * Push alerts (new in this API; docs/NOTIFICATIONS.md). Members only: guests, people still
 * setting up, and under-18s waiting for a guardian get no pushes.
 *
 *   GET    /v1/me/push               your choices, your devices, and the server's browser key
 *   PUT    /v1/me/push/device        turn alerts on for this phone or browser
 *   DELETE /v1/me/push/device        turn them off for this phone or browser
 *   DELETE /v1/me/push/devices/:id   stop alerts to one of your other devices
 *   PATCH  /v1/me/push/settings      change what is pushed, and quiet nights
 *   POST   /v1/me/push/test          send a test alert to this device
 */
const common_1 = require("@nestjs/common");
const push_1 = require("@ischoolie/shared/push");
const app_tokens_1 = require("../app.tokens");
const access_1 = require("../auth/access");
const zod_pipe_1 = require("../common/zod.pipe");
const core_controller_1 = require("../social/routes/core.controller");
const scope_1 = require("../social/scope");
const P = __importStar(require("./settings"));
const transport_1 = require("./transport");
let PushRoutes = class PushRoutes {
    r;
    config;
    now;
    constructor(r, config, now) {
        this.r = r;
        this.config = config;
        this.now = now;
    }
    get(ctx) {
        return this.r.run(ctx, (s) => P.getPushSettings(s, this.config, this.now()));
    }
    register(ctx, body) {
        return this.r.run(ctx, (s) => P.registerDevice(s, body, this.config, this.now()));
    }
    removeThis(ctx) {
        return this.r.run(ctx, (s) => P.removeThisDevice(s, this.config, this.now()));
    }
    remove(ctx, deviceId) {
        return this.r.run(ctx, (s) => P.removeDevice(s, deviceId, this.config, this.now()));
    }
    update(ctx, body) {
        return this.r.run(ctx, (s) => P.updatePushSettings(s, body, this.config, this.now()));
    }
    test(ctx) {
        return this.r.run(ctx, (s) => P.sendTestPush(s, this.now()));
    }
};
exports.PushRoutes = PushRoutes;
__decorate([
    (0, common_1.Get)(),
    (0, access_1.Allow)("member"),
    __param(0, (0, access_1.CurrentCtx)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], PushRoutes.prototype, "get", null);
__decorate([
    (0, common_1.Put)("device"),
    (0, access_1.Allow)("member"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Body)(new zod_pipe_1.ZodPipe(push_1.pushDeviceSchema))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], PushRoutes.prototype, "register", null);
__decorate([
    (0, common_1.Delete)("device"),
    (0, access_1.Allow)("member"),
    __param(0, (0, access_1.CurrentCtx)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], PushRoutes.prototype, "removeThis", null);
__decorate([
    (0, common_1.Delete)("devices/:id"),
    (0, access_1.Allow)("member"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", core_controller_1.id)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], PushRoutes.prototype, "remove", null);
__decorate([
    (0, common_1.Patch)("settings"),
    (0, access_1.Allow)("member"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Body)(new zod_pipe_1.ZodPipe(push_1.pushSettingsSchema))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], PushRoutes.prototype, "update", null);
__decorate([
    (0, common_1.Post)("test"),
    (0, common_1.HttpCode)(202),
    (0, access_1.Allow)("member"),
    __param(0, (0, access_1.CurrentCtx)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], PushRoutes.prototype, "test", null);
exports.PushRoutes = PushRoutes = __decorate([
    (0, common_1.Controller)("me/push"),
    __param(0, (0, common_1.Inject)(scope_1.Runner)),
    __param(1, (0, common_1.Inject)(transport_1.PUSH_CONFIG)),
    __param(2, (0, common_1.Inject)(app_tokens_1.CLOCK)),
    __metadata("design:paramtypes", [scope_1.Runner, Object, Function])
], PushRoutes);
//# sourceMappingURL=push.controller.js.map