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
exports.AccountsService = exports.PROVIDER = void 0;
/**
 * Creating a profile (onboarding) and recording a date of birth.
 *
 * Onboarding needs a confirmed email address, a username that follows the shared rules (the app
 * checks the same ones), a name, and a date of birth. Under 13 is refused and nothing is stored.
 */
const common_1 = require("@nestjs/common");
const drizzle_orm_1 = require("drizzle-orm");
const text_1 = require("@ischoolie/shared/text");
const app_tokens_1 = require("../app.tokens");
const api_error_1 = require("../common/api-error");
const schema_1 = require("../db/schema");
const tx_1 = require("../db/tx");
const rate_limit_1 = require("../auth/rate-limit");
const tokens_1 = require("../auth/tokens");
const age_1 = require("./age");
exports.PROVIDER = "workos";
const tooYoung = () => (0, api_error_1.forbidden)("UNDER_MINIMUM_AGE", `You need to be at least ${age_1.MINIMUM_AGE} to use iSchoolie.`);
const handleTaken = () => (0, api_error_1.conflict)("That username has been taken. Please choose another.");
/** Postgres unique-constraint violation, possibly wrapped by Drizzle. */
function isUniqueViolation(e) {
    for (let x = e, i = 0; x && i < 5; x = x.cause, i++) {
        if (x.code === "23505")
            return true;
    }
    return false;
}
let AccountsService = class AccountsService {
    db;
    workspaceId;
    now;
    limits;
    constructor(db, workspaceId, now, limits) {
        this.db = db;
        this.workspaceId = workspaceId;
        this.now = now;
        this.limits = limits;
    }
    async handleAvailable(handle) {
        const problem = (0, text_1.validateHandle)(handle);
        if (problem)
            return { available: false, reason: problem };
        const rows = await (0, tx_1.withActor)(this.db, { workspaceId: this.workspaceId, userId: null }, (tx) => tx.select({ id: schema_1.user.id }).from(schema_1.user).where((0, drizzle_orm_1.eq)(schema_1.user.handleLower, handle.toLowerCase())).limit(1));
        return rows.length ? { available: false, reason: "That username has been taken." } : { available: true, reason: null };
    }
    async onboard(v, input) {
        await this.limits.check("onboarding", v.session.subject);
        // WorkOS normally won't finish a sign-in before the address is confirmed; enforce it here too.
        if (!v.session.emailVerified) {
            throw (0, api_error_1.forbidden)("EMAIL_NOT_VERIFIED", "Confirm your email address first: sign out, sign in again and enter the code we email you.");
        }
        const handle = input.handle.trim();
        const handleProblem = (0, text_1.validateHandle)(handle);
        if (handleProblem)
            throw (0, api_error_1.invalid)(handleProblem);
        const displayName = input.displayName.replace(/\s+/g, " ").trim();
        if ((0, text_1.graphemeLength)(displayName) < 1 || (0, text_1.graphemeLength)(displayName) > text_1.NAME_MAX)
            throw (0, api_error_1.invalid)(`Name must be 1–${text_1.NAME_MAX} characters.`);
        const now = this.now();
        const dateProblem = (0, age_1.birthDateProblem)(input.birthDate, now);
        if (dateProblem)
            throw (0, api_error_1.invalid)(dateProblem);
        if ((0, age_1.ageOn)(input.birthDate, now) < age_1.MINIMUM_AGE)
            throw tooYoung();
        const userId = (0, tokens_1.newId)();
        try {
            await (0, tx_1.withActor)(this.db, { workspaceId: this.workspaceId, userId }, async (tx) => {
                const existing = await tx.select({ id: schema_1.authIdentity.id }).from(schema_1.authIdentity).where((0, drizzle_orm_1.eq)(schema_1.authIdentity.subject, v.session.subject)).limit(1);
                if (existing.length)
                    throw (0, api_error_1.conflict)("This account already has a profile.");
                await tx.insert(schema_1.user).values({ id: userId, workspaceId: this.workspaceId, handle, handleLower: handle.toLowerCase(), displayName, isSeedActor: false });
                await tx.insert(schema_1.preferences).values({ userId, workspaceId: this.workspaceId, updatedAt: new Date(now) });
                await tx.insert(schema_1.authIdentity).values({ id: (0, tokens_1.newId)(), provider: exports.PROVIDER, subject: v.session.subject, userId, email: v.session.email || null });
                await tx.insert(schema_1.accountPrivate).values({ userId, workspaceId: this.workspaceId, birthDate: input.birthDate });
                await tx.update(schema_1.apiSession).set({ userId }).where((0, drizzle_orm_1.eq)(schema_1.apiSession.id, v.session.id));
            }, { authSubject: v.session.subject, sessionTokenHash: (0, tokens_1.hashToken)(v.token) });
        }
        catch (e) {
            if (e instanceof api_error_1.ApiError)
                throw e;
            if (isUniqueViolation(e))
                throw handleTaken();
            throw e;
        }
        return { handle };
    }
    /** A profile from before age checks records its date of birth, once. */
    async recordAge(userId, birthDate) {
        const now = this.now();
        const problem = (0, age_1.birthDateProblem)(birthDate, now);
        if (problem)
            throw (0, api_error_1.invalid)(problem);
        try {
            await (0, tx_1.withActor)(this.db, { workspaceId: this.workspaceId, userId }, (tx) => tx.insert(schema_1.accountPrivate).values({ userId, workspaceId: this.workspaceId, birthDate }));
        }
        catch (e) {
            if (isUniqueViolation(e))
                throw (0, api_error_1.conflict)("Your date of birth is already recorded.");
            throw e;
        }
        // Kept, so the account stays closed instead of the date being tried again.
        if ((0, age_1.ageOn)(birthDate, now) < age_1.MINIMUM_AGE)
            throw tooYoung();
        return { recorded: true };
    }
};
exports.AccountsService = AccountsService;
exports.AccountsService = AccountsService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, common_1.Inject)(app_tokens_1.DB)),
    __param(1, (0, common_1.Inject)(app_tokens_1.WORKSPACE_ID)),
    __param(2, (0, common_1.Inject)(app_tokens_1.CLOCK)),
    __param(3, (0, common_1.Inject)(rate_limit_1.RateLimiter)),
    __metadata("design:paramtypes", [Object, String, Function, rate_limit_1.RateLimiter])
], AccountsService);
//# sourceMappingURL=accounts.service.js.map