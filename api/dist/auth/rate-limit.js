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
exports.RateLimiter = exports.LIMITS = void 0;
/**
 * Rate limits, counted in Valkey so every API process shares them. Fixed windows: simple, and
 * enough to stop guessing codes or flooding sign-in.
 */
const common_1 = require("@nestjs/common");
const api_error_1 = require("../common/api-error");
const store_1 = require("./store");
exports.LIMITS = {
    /** Starting a sign-in (web or app), per network address. */
    signInStart: { limit: 30, windowSeconds: 600 },
    /** Coming back from WorkOS, per network address. */
    signInCallback: { limit: 30, windowSeconds: 600 },
    /** Swapping an app code for a token, per network address. */
    appToken: { limit: 30, windowSeconds: 600 },
    /** Creating a profile, per account. */
    onboarding: { limit: 20, windowSeconds: 3600 },
    /** Making consent codes, per child. */
    consentCode: { limit: 5, windowSeconds: 3600 },
    /** Entering consent codes (stops guessing), per guardian. */
    consentAccept: { limit: 10, windowSeconds: 3600 },
};
let RateLimiter = class RateLimiter {
    store;
    constructor(store) {
        this.store = store;
    }
    async check(name, key, message = "Too many attempts. Wait a while and try again.") {
        const { limit, windowSeconds } = exports.LIMITS[name];
        const count = await this.store.hit(`rl:${name}:${key}`, windowSeconds);
        if (count > limit)
            throw (0, api_error_1.tooMany)(message, windowSeconds);
    }
    /** The old app's rateLimit(): any key, limit and window. Same default message. */
    async hit(key, limit, windowSeconds, message = "You’re doing that too often. Try again in a moment.") {
        const count = await this.store.hit(`rl:${key}`, windowSeconds);
        if (count > limit)
            throw (0, api_error_1.tooMany)(message, windowSeconds);
    }
};
exports.RateLimiter = RateLimiter;
exports.RateLimiter = RateLimiter = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, common_1.Inject)(store_1.STORE)),
    __metadata("design:paramtypes", [Object])
], RateLimiter);
//# sourceMappingURL=rate-limit.js.map