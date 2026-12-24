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
exports.Runner = void 0;
/**
 * What every ported service function receives instead of the old app's global `prisma`:
 * the request's transaction (row-level security set for this person, see db/tx.ts), the
 * request's context, and the rate limiter. One request, one transaction.
 */
const common_1 = require("@nestjs/common");
const app_tokens_1 = require("../app.tokens");
const rate_limit_1 = require("../auth/rate-limit");
const tx_1 = require("../db/tx");
let Runner = class Runner {
    db;
    limiter;
    constructor(db, limiter) {
        this.db = db;
        this.limiter = limiter;
    }
    run(ctx, work, lookups) {
        return (0, tx_1.withActor)(this.db, { workspaceId: ctx.workspace.id, userId: ctx.userId }, (tx) => work({ tx, ctx, limit: (key, limit, windowSec, message) => this.limiter.hit(key, limit, windowSec, message) }), lookups);
    }
};
exports.Runner = Runner;
exports.Runner = Runner = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, common_1.Inject)(app_tokens_1.DB)),
    __param(1, (0, common_1.Inject)(rate_limit_1.RateLimiter)),
    __metadata("design:paramtypes", [Object, rate_limit_1.RateLimiter])
], Runner);
//# sourceMappingURL=scope.js.map