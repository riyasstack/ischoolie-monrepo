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
exports.HealthController = void 0;
const common_1 = require("@nestjs/common");
const probes_1 = require("../infra/probes");
const access_1 = require("../auth/access");
const envelope_1 = require("../common/envelope");
const PROBE_TIMEOUT_MS = 2_000;
/**
 * GET /v1/health: is the API able to reach the database and Valkey? Answers 200 or 503 with
 * "ok"/"error" per dependency, and nothing else: no versions, settings or error details, which
 * stay in the server log.
 */
let HealthController = class HealthController {
    probes;
    constructor(probes) {
        this.probes = probes;
    }
    async check(res) {
        const results = await Promise.allSettled(this.probes.map((p) => (0, probes_1.withTimeout)(p.check(), PROBE_TIMEOUT_MS)));
        const checks = {};
        this.probes.forEach((p, i) => {
            checks[p.name] = results[i]?.status === "fulfilled" ? "ok" : "error";
        });
        const report = { status: Object.values(checks).every((c) => c === "ok") ? "ok" : "error", checks };
        if (report.status !== "ok")
            res.status(503);
        return report;
    }
};
exports.HealthController = HealthController;
__decorate([
    (0, common_1.Get)(),
    (0, common_1.Header)("Cache-Control", "no-store"),
    __param(0, (0, common_1.Res)({ passthrough: true })),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], HealthController.prototype, "check", null);
exports.HealthController = HealthController = __decorate([
    (0, common_1.Controller)("health"),
    (0, access_1.Allow)("public"),
    (0, envelope_1.Raw)(),
    __param(0, (0, common_1.Inject)(probes_1.PROBES)),
    __metadata("design:paramtypes", [Array])
], HealthController);
//# sourceMappingURL=health.controller.js.map