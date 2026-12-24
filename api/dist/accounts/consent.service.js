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
exports.ConsentService = exports.RELATIONSHIPS = exports.CONSENT_CODE_MS = void 0;
/**
 * Parent or guardian consent for members aged 13-17 (decision 1: locked until consent).
 *
 * The child makes a one-time code (valid 7 days) and gives it to their parent or guardian, who
 * signs in with their own adult account and enters it. Only the latest record counts; a guardian
 * who consented can withdraw, which locks the account again. The database itself enforces who
 * may record what (drizzle/0003_accounts_security.sql).
 *
 * The guardian's adulthood is their own declared date of birth: see docs/AUTH.md.
 */
const common_1 = require("@nestjs/common");
const drizzle_orm_1 = require("drizzle-orm");
const app_tokens_1 = require("../app.tokens");
const api_error_1 = require("../common/api-error");
const schema_1 = require("../db/schema");
const tx_1 = require("../db/tx");
const rate_limit_1 = require("../auth/rate-limit");
const sessions_service_1 = require("../auth/sessions.service");
const tokens_1 = require("../auth/tokens");
const age_1 = require("./age");
exports.CONSENT_CODE_MS = 7 * 24 * 60 * 60 * 1000;
exports.RELATIONSHIPS = ["parent", "guardian"];
const badCode = () => new api_error_1.ApiError("INVALID_CODE", "That code isn't valid. Check it, or ask for a new one.");
let ConsentService = class ConsentService {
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
    /** A locked child makes a code for their guardian. Their older unused codes stop working. */
    async createCode(childId) {
        await this.limits.check("consentCode", childId, "Too many codes. Wait an hour and try again.");
        const code = (0, tokens_1.newHumanCode)();
        const expiresAt = (0, sessions_service_1.toDb)(this.now() + exports.CONSENT_CODE_MS);
        await (0, tx_1.withActor)(this.db, { workspaceId: this.workspaceId, userId: childId }, async (tx) => {
            await tx.delete(schema_1.guardianConsentRequest).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(schema_1.guardianConsentRequest.childId, childId), (0, drizzle_orm_1.isNull)(schema_1.guardianConsentRequest.usedAt)));
            await tx.insert(schema_1.guardianConsentRequest).values({ id: (0, tokens_1.newId)(), workspaceId: this.workspaceId, childId, codeHash: (0, tokens_1.hashHumanCode)(code), expiresAt });
        });
        return { code, expiresAt: new Date((0, sessions_service_1.fromDb)(expiresAt)).toISOString() };
    }
    /** An adult member enters a child's code and consents. */
    async accept(guardian, code, relationship) {
        await this.limits.check("consentAccept", guardian.profile.id);
        if (guardian.profile.age === null || guardian.profile.age < age_1.ADULT_AGE) {
            throw new api_error_1.ApiError("ADULT_REQUIRED", `Only someone ${age_1.ADULT_AGE} or older can give consent.`);
        }
        const codeHash = (0, tokens_1.hashHumanCode)(code);
        const now = (0, sessions_service_1.toDb)(this.now());
        return (0, tx_1.withActor)(this.db, { workspaceId: this.workspaceId, userId: guardian.profile.id }, async (tx) => {
            const [request] = await tx.select().from(schema_1.guardianConsentRequest).where((0, drizzle_orm_1.eq)(schema_1.guardianConsentRequest.codeHash, codeHash)).limit(1);
            if (!request || request.usedAt || (0, sessions_service_1.fromDb)(request.expiresAt) <= this.now())
                throw badCode();
            if (request.childId === guardian.profile.id)
                throw (0, api_error_1.invalid)("You can't give consent for yourself.");
            await tx.insert(schema_1.accountConsent).values({
                id: (0, tokens_1.newId)(),
                workspaceId: this.workspaceId,
                childId: request.childId,
                guardianId: guardian.profile.id,
                granted: true,
                relationship,
                version: age_1.CONSENT_VERSION,
                createdAt: now,
            });
            await tx.update(schema_1.guardianConsentRequest).set({ usedAt: now }).where((0, drizzle_orm_1.eq)(schema_1.guardianConsentRequest.id, request.id));
            const [child] = await tx.select({ handle: schema_1.user.handle, displayName: schema_1.user.displayName }).from(schema_1.user).where((0, drizzle_orm_1.eq)(schema_1.user.id, request.childId)).limit(1);
            return { child: { id: request.childId, handle: child?.handle ?? "", displayName: child?.displayName ?? "" } };
        }, { consentCodeHash: codeHash });
    }
    /** A guardian who consented withdraws it; the child's account locks again. */
    async withdraw(guardianId, childId) {
        await (0, tx_1.withActor)(this.db, { workspaceId: this.workspaceId, userId: guardianId }, async (tx) => {
            const [latest] = await tx
                .select({ granted: schema_1.accountConsent.granted, createdAt: schema_1.accountConsent.createdAt })
                .from(schema_1.accountConsent)
                .where((0, drizzle_orm_1.eq)(schema_1.accountConsent.childId, childId))
                .orderBy((0, drizzle_orm_1.desc)(schema_1.accountConsent.createdAt), (0, drizzle_orm_1.desc)(schema_1.accountConsent.id))
                .limit(1);
            const [mine] = await tx
                .select({ id: schema_1.accountConsent.id })
                .from(schema_1.accountConsent)
                .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(schema_1.accountConsent.childId, childId), (0, drizzle_orm_1.eq)(schema_1.accountConsent.guardianId, guardianId), (0, drizzle_orm_1.eq)(schema_1.accountConsent.granted, true)))
                .limit(1);
            // Rows of children you never consented for aren't visible: same answer as "nothing to withdraw".
            if (!mine)
                throw new api_error_1.ApiError("NOT_FOUND", "There's no consent of yours to withdraw.");
            if (!latest?.granted)
                throw (0, api_error_1.conflict)("Consent is already withdrawn.");
            await tx.insert(schema_1.accountConsent).values({
                id: (0, tokens_1.newId)(),
                workspaceId: this.workspaceId,
                childId,
                guardianId,
                granted: false,
                version: age_1.CONSENT_VERSION,
                // Always after the consent it withdraws (the latest record decides), even within one millisecond.
                createdAt: (0, sessions_service_1.toDb)(Math.max(this.now(), (0, sessions_service_1.fromDb)(latest.createdAt) + 1)),
            });
        });
        return { withdrawn: true };
    }
    /** Your consent status as a child, and the children you've consented for. */
    async overview(userId, isMinor) {
        return (0, tx_1.withActor)(this.db, { workspaceId: this.workspaceId, userId }, async (tx) => {
            let asChild = null;
            if (isMinor) {
                const [latest] = await tx
                    .select({ granted: schema_1.accountConsent.granted })
                    .from(schema_1.accountConsent)
                    .where((0, drizzle_orm_1.eq)(schema_1.accountConsent.childId, userId))
                    .orderBy((0, drizzle_orm_1.desc)(schema_1.accountConsent.createdAt), (0, drizzle_orm_1.desc)(schema_1.accountConsent.id))
                    .limit(1);
                const [pending] = await tx
                    .select({ expiresAt: schema_1.guardianConsentRequest.expiresAt })
                    .from(schema_1.guardianConsentRequest)
                    .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(schema_1.guardianConsentRequest.childId, userId), (0, drizzle_orm_1.isNull)(schema_1.guardianConsentRequest.usedAt)))
                    .orderBy((0, drizzle_orm_1.desc)(schema_1.guardianConsentRequest.createdAt))
                    .limit(1);
                const live = pending && (0, sessions_service_1.fromDb)(pending.expiresAt) > this.now() ? new Date((0, sessions_service_1.fromDb)(pending.expiresAt)).toISOString() : null;
                asChild = { status: latest ? (latest.granted ? "granted" : "withdrawn") : "none", pendingCodeExpiresAt: live };
            }
            const given = await tx
                .select({ childId: schema_1.accountConsent.childId })
                .from(schema_1.accountConsent)
                .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(schema_1.accountConsent.guardianId, userId), (0, drizzle_orm_1.eq)(schema_1.accountConsent.granted, true)));
            const childIds = [...new Set(given.map((g) => g.childId))];
            const asGuardian = [];
            if (childIds.length) {
                const kids = await tx.select({ id: schema_1.user.id, handle: schema_1.user.handle, displayName: schema_1.user.displayName }).from(schema_1.user).where((0, drizzle_orm_1.inArray)(schema_1.user.id, childIds));
                const history = await tx
                    .select({ childId: schema_1.accountConsent.childId, granted: schema_1.accountConsent.granted, createdAt: schema_1.accountConsent.createdAt, id: schema_1.accountConsent.id })
                    .from(schema_1.accountConsent)
                    .where((0, drizzle_orm_1.inArray)(schema_1.accountConsent.childId, childIds))
                    .orderBy((0, drizzle_orm_1.desc)(schema_1.accountConsent.createdAt), (0, drizzle_orm_1.desc)(schema_1.accountConsent.id));
                for (const k of kids) {
                    const latest = history.find((h) => h.childId === k.id);
                    asGuardian.push({ ...k, consentActive: !!latest?.granted });
                }
            }
            return { asChild, asGuardian };
        });
    }
};
exports.ConsentService = ConsentService;
exports.ConsentService = ConsentService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, common_1.Inject)(app_tokens_1.DB)),
    __param(1, (0, common_1.Inject)(app_tokens_1.WORKSPACE_ID)),
    __param(2, (0, common_1.Inject)(app_tokens_1.CLOCK)),
    __param(3, (0, common_1.Inject)(rate_limit_1.RateLimiter)),
    __metadata("design:paramtypes", [Object, String, Function, rate_limit_1.RateLimiter])
], ConsentService);
//# sourceMappingURL=consent.service.js.map