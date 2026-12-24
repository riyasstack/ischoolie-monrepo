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
exports.SessionService = exports.fromDb = exports.toDb = exports.LIFETIMES = void 0;
/**
 * Our own sessions (brief §6): WorkOS proves who someone is once, at sign-in; after that the API
 * issues its own session. Only token hashes are stored.
 *
 *   web  HttpOnly cookie. Ends after 7 days unused, and 30 days after sign-in whatever happens.
 *   app  bearer token in the phone's keychain. Ends after 60 days unused.
 *
 * Sessions also end on sign-out, when WorkOS ends its session (sign-out elsewhere, password
 * reset; checked every 5 minutes) and while the profile is suspended (checked on every request).
 */
const common_1 = require("@nestjs/common");
const drizzle_orm_1 = require("drizzle-orm");
const app_tokens_1 = require("../app.tokens");
const schema_1 = require("../db/schema");
const tx_1 = require("../db/tx");
const tokens_1 = require("./tokens");
const workos_1 = require("./workos");
const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
exports.LIFETIMES = {
    webIdle: 7 * DAY,
    webMax: 30 * DAY,
    appIdle: 60 * DAY,
    appCode: 5 * MINUTE,
    workosCheck: 5 * MINUTE,
    touch: 5 * MINUTE,
};
/** Timestamps are stored as UTC without a time zone ("2026-12-09 10:00:00.000"). */
const toDb = (ms) => new Date(ms).toISOString().replace("T", " ").replace("Z", "");
exports.toDb = toDb;
const fromDb = (s) => Date.parse(`${s.replace(" ", "T")}Z`);
exports.fromDb = fromDb;
let SessionService = class SessionService {
    db;
    workos;
    workspaceId;
    now;
    constructor(db, workos, workspaceId, now) {
        this.db = db;
        this.workos = workos;
        this.workspaceId = workspaceId;
        this.now = now;
    }
    /** The profile linked to a WorkOS account, if it has one. */
    async userIdFor(subject) {
        const rows = await (0, tx_1.withActor)(this.db, { workspaceId: this.workspaceId, userId: null }, (tx) => tx.select({ userId: schema_1.authIdentity.userId }).from(schema_1.authIdentity).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(schema_1.authIdentity.provider, "workos"), (0, drizzle_orm_1.eq)(schema_1.authIdentity.subject, subject))).limit(1), { authSubject: subject });
        return rows[0]?.userId ?? null;
    }
    /** Whether iSchoolie has suspended this profile (it can't sign in). */
    async isSuspended(userId) {
        const rows = await (0, tx_1.withActor)(this.db, { workspaceId: this.workspaceId, userId }, (tx) => tx.select({ suspended: schema_1.user.suspended }).from(schema_1.user).where((0, drizzle_orm_1.eq)(schema_1.user.id, userId)).limit(1));
        return rows[0]?.suspended ?? false;
    }
    async insert(account, userId, values) {
        await (0, tx_1.withActor)(this.db, { workspaceId: this.workspaceId, userId }, (tx) => tx.insert(schema_1.apiSession).values({
            id: (0, tokens_1.newId)(),
            workspaceId: this.workspaceId,
            subject: account.id,
            workosSessionId: account.sessionId,
            email: account.email,
            emailVerified: account.emailVerified,
            name: account.name,
            userId,
            // One clock for every session time (the API's), so expiry maths never mixes two.
            createdAt: (0, exports.toDb)(this.now()),
            lastSeenAt: (0, exports.toDb)(this.now()),
            lastCheckedAt: (0, exports.toDb)(this.now()),
            ...values,
        }), { authSubject: account.id });
    }
    /** A web session; returns the token for the cookie and how long the cookie may live. */
    async createWebSession(account, userId) {
        const token = (0, tokens_1.newToken)();
        await this.insert(account, userId, { kind: "web", tokenHash: (0, tokens_1.hashToken)(token), expiresAt: (0, exports.toDb)(this.now() + exports.LIFETIMES.webIdle) });
        return { token, maxAgeMs: exports.LIFETIMES.webMax };
    }
    /** An app sign-in waiting for its one-time code to be swapped (bound to the app's PKCE challenge). */
    async createAppCode(account, userId, challenge) {
        const code = (0, tokens_1.newToken)();
        const expires = (0, exports.toDb)(this.now() + exports.LIFETIMES.appCode);
        await this.insert(account, userId, { kind: "app", codeHash: (0, tokens_1.hashToken)(code), challenge, codeExpiresAt: expires, expiresAt: expires });
        return code;
    }
    /** Swaps an app's one-time code + PKCE verifier for its session token, once. */
    async exchangeAppCode(code, verifier) {
        const codeHash = (0, tokens_1.hashToken)(code);
        const token = (0, tokens_1.newToken)();
        const tokenHash = (0, tokens_1.hashToken)(token);
        const now = this.now();
        const done = await (0, tx_1.withActor)(this.db, { workspaceId: this.workspaceId, userId: null }, (tx) => tx
            .update(schema_1.apiSession)
            .set({ tokenHash, codeHash: null, challenge: null, codeExpiresAt: null, expiresAt: (0, exports.toDb)(now + exports.LIFETIMES.appIdle), lastSeenAt: (0, exports.toDb)(now) })
            .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(schema_1.apiSession.codeHash, codeHash), (0, drizzle_orm_1.eq)(schema_1.apiSession.challenge, (0, tokens_1.pkceChallenge)(verifier)), (0, drizzle_orm_1.sql) `${schema_1.apiSession.codeExpiresAt} > ${(0, exports.toDb)(now)}`))
            .returning({ id: schema_1.apiSession.id }), { sessionCodeHash: codeHash, sessionTokenHash: tokenHash });
        return done.length === 1 ? token : null;
    }
    /**
     * The live session behind a token, or null. Slides the expiry while it's used, asks WorkOS
     * every few minutes whether it ended its session, and links a session started before onboarding.
     */
    async resolve(token, kind) {
        const tokenHash = (0, tokens_1.hashToken)(token);
        const now = this.now();
        const rows = await (0, tx_1.withActor)(this.db, { workspaceId: this.workspaceId, userId: null }, (tx) => tx.select().from(schema_1.apiSession).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(schema_1.apiSession.tokenHash, tokenHash), (0, drizzle_orm_1.sql) `${schema_1.apiSession.expiresAt} > ${(0, exports.toDb)(now)}`)).limit(1), { sessionTokenHash: tokenHash });
        const s = rows[0];
        if (!s || s.kind !== kind)
            return null;
        let checked = false;
        if (s.workosSessionId && now - (0, exports.fromDb)(s.lastCheckedAt) > exports.LIFETIMES.workosCheck) {
            let revoked = false;
            try {
                revoked = await this.workos.sessionRevoked(s.subject, s.workosSessionId);
                checked = true;
            }
            catch {
                // WorkOS unreachable: keep the session and ask again next time.
            }
            if (revoked) {
                await this.revoke(token);
                return null;
            }
        }
        let userId = s.userId;
        if (!userId)
            userId = await this.userIdFor(s.subject);
        if (checked || userId !== s.userId || now - (0, exports.fromDb)(s.lastSeenAt) > exports.LIFETIMES.touch) {
            const expiresAt = kind === "web" ? Math.min(now + exports.LIFETIMES.webIdle, (0, exports.fromDb)(s.createdAt) + exports.LIFETIMES.webMax) : now + exports.LIFETIMES.appIdle;
            await (0, tx_1.withActor)(this.db, { workspaceId: this.workspaceId, userId }, (tx) => tx
                .update(schema_1.apiSession)
                .set({ lastSeenAt: (0, exports.toDb)(now), expiresAt: (0, exports.toDb)(expiresAt), ...(checked ? { lastCheckedAt: (0, exports.toDb)(now) } : {}), ...(userId !== s.userId ? { userId } : {}) })
                .where((0, drizzle_orm_1.eq)(schema_1.apiSession.id, s.id)), { sessionTokenHash: tokenHash });
        }
        return { id: s.id, kind: s.kind, subject: s.subject, email: s.email, emailVerified: s.emailVerified, name: s.name, userId, workosSessionId: s.workosSessionId, signedInAt: (0, exports.fromDb)(s.createdAt) };
    }
    /** Ends the session behind this token (sign-out). Returns it, for the WorkOS sign-out link. */
    async revoke(token) {
        const tokenHash = (0, tokens_1.hashToken)(token);
        const rows = await (0, tx_1.withActor)(this.db, { workspaceId: this.workspaceId, userId: null }, (tx) => tx.delete(schema_1.apiSession).where((0, drizzle_orm_1.eq)(schema_1.apiSession.tokenHash, tokenHash)).returning({ workosSessionId: schema_1.apiSession.workosSessionId }), { sessionTokenHash: tokenHash });
        return rows[0] ?? null;
    }
};
exports.SessionService = SessionService;
exports.SessionService = SessionService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, common_1.Inject)(app_tokens_1.DB)),
    __param(1, (0, common_1.Inject)(workos_1.WORKOS)),
    __param(2, (0, common_1.Inject)(app_tokens_1.WORKSPACE_ID)),
    __param(3, (0, common_1.Inject)(app_tokens_1.CLOCK)),
    __metadata("design:paramtypes", [Object, Object, String, Function])
], SessionService);
//# sourceMappingURL=sessions.service.js.map