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
Object.defineProperty(exports, "__esModule", { value: true });
exports.deliverPush = deliverPush;
exports.checkPhoneReceipts = checkPhoneReceipts;
/**
 * The push jobs (queued by queue.ts, run by jobs/worker.ts).
 *
 * A push goes out only if, at sending time: the account is active (not suspended, old enough, a
 * guardian has consented for under-18s); the person wants that category; there is still something
 * new and unread that their own Alerts or inbox would show (mutes, muted words, filters and blocks
 * apply, and a message they've already read isn't pushed); and the device's sign-in session is
 * still live. Quiet nights skip devices where it's 10 pm to 7 am. Each job runs as the recipient,
 * so row-level security limits it to their own rows.
 *
 * Network calls happen outside the database transactions.
 */
const common_1 = require("@nestjs/common");
const drizzle_orm_1 = require("drizzle-orm");
const zod_1 = require("zod");
const schemas_1 = require("@ischoolie/shared/schemas");
const age_1 = require("../accounts/age");
const sessions_service_1 = require("../auth/sessions.service");
const t = __importStar(require("../db/schema"));
const tx_1 = require("../db/tx");
const notifications_1 = require("../social/notifications");
const rules_1 = require("./rules");
const queue_1 = require("./queue");
const log = new common_1.Logger("push");
const pushInput = zod_1.z.object({
    workspaceId: schemas_1.idSchema,
    userId: schemas_1.idSchema,
    category: zod_1.z.enum([...rules_1.PUSH_CATEGORIES, "test"]),
    conversationId: schemas_1.idSchema.optional(),
    sessionId: zod_1.z.string().min(1).max(100).optional(),
    since: zod_1.z.string().datetime(),
});
const receiptsInput = zod_1.z.object({
    workspaceId: schemas_1.idSchema,
    userId: schemas_1.idSchema,
    tickets: zod_1.z.array(zod_1.z.object({ id: zod_1.z.string().min(1).max(100), deviceId: schemas_1.idSchema })).min(1).max(100),
});
/** The newest this many of someone's devices get each push (Expo takes 100 per request). */
const MAX_DEVICES = 50;
/** How long a push waits for an offline device before the push service drops it. */
const TTL_SECONDS = 24 * 3600;
/** The recipient as the "person acting" for the shared notification filters. */
const recipientCtx = (workspaceId, userId) => ({
    workspace: { id: workspaceId },
    actor: { id: userId, handle: "" },
    userId,
    viewer: "member",
    member: true,
    session: null,
    profile: null,
});
/** Is there still something new and unread for this push to point at? */
async function stillNew(tx, job) {
    if (job.category === "test")
        return true;
    // What the push is about happened at `since`; a few seconds' leeway because a notification is
    // stamped when its request began (and by the database's clock).
    const cutoff = new Date(Date.parse(job.since) - 5000);
    if (job.category === "messages") {
        if (!job.conversationId)
            return false;
        const [me] = await tx
            .select({ status: t.participant.status, muted: t.participant.muted, leftAt: t.participant.leftAt, lastReadAt: t.participant.lastReadAt })
            .from(t.participant)
            .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.participant.conversationId, job.conversationId), (0, drizzle_orm_1.eq)(t.participant.userId, job.userId)))
            .limit(1);
        // Message requests (people you don't know) and muted or left conversations never push.
        if (!me || me.leftAt || me.status !== "ACCEPTED" || me.muted)
            return false;
        const [unread] = await tx
            .select({ id: t.message.id })
            .from(t.message)
            .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.message.workspaceId, job.workspaceId), (0, drizzle_orm_1.eq)(t.message.conversationId, job.conversationId), (0, drizzle_orm_1.ne)(t.message.senderId, job.userId), (0, drizzle_orm_1.gt)(t.message.createdAt, me.lastReadAt), (0, drizzle_orm_1.gt)(t.message.createdAt, cutoff)))
            .limit(1);
        return !!unread;
    }
    const scope = { tx, ctx: recipientCtx(job.workspaceId, job.userId), limit: async () => { } };
    return (0, notifications_1.hasNewVisibleNotification)(scope, rules_1.KINDS[job.category], cutoff);
}
async function plan(tx, job, now) {
    const [u] = await tx
        .select({ suspended: t.user.suspended })
        .from(t.user)
        .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.user.workspaceId, job.workspaceId), (0, drizzle_orm_1.eq)(t.user.id, job.userId)))
        .limit(1);
    if (!u || u.suspended)
        return null;
    const [p] = await tx.select({ birthDate: t.accountPrivate.birthDate }).from(t.accountPrivate).where((0, drizzle_orm_1.eq)(t.accountPrivate.userId, job.userId)).limit(1);
    const age = p ? (0, age_1.ageOn)(p.birthDate, now) : null;
    if (age === null || age < age_1.MINIMUM_AGE)
        return null;
    const under18 = age < age_1.ADULT_AGE;
    if (under18) {
        const [c] = await tx
            .select({ granted: t.accountConsent.granted })
            .from(t.accountConsent)
            .where((0, drizzle_orm_1.eq)(t.accountConsent.childId, job.userId))
            .orderBy((0, drizzle_orm_1.desc)(t.accountConsent.createdAt), (0, drizzle_orm_1.desc)(t.accountConsent.id))
            .limit(1);
        if (!c?.granted)
            return null;
    }
    const [row] = await tx.select().from(t.pushSettings).where((0, drizzle_orm_1.eq)(t.pushSettings.userId, job.userId)).limit(1);
    const choices = (0, rules_1.effectiveChoices)(row, under18);
    if (job.category !== "test" && !choices.categories[job.category])
        return null;
    if (!(await stillNew(tx, job)))
        return null;
    const devices = await tx
        .select({ id: t.pushDevice.id, kind: t.pushDevice.kind, token: t.pushDevice.token, p256dh: t.pushDevice.p256dh, auth: t.pushDevice.auth, timeZone: t.pushDevice.timeZone })
        .from(t.pushDevice)
        .innerJoin(t.apiSession, (0, drizzle_orm_1.eq)(t.apiSession.id, t.pushDevice.sessionId))
        .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.pushDevice.workspaceId, job.workspaceId), (0, drizzle_orm_1.eq)(t.pushDevice.userId, job.userId), (0, drizzle_orm_1.gt)(t.apiSession.expiresAt, (0, sessions_service_1.toDb)(now)), job.sessionId ? (0, drizzle_orm_1.eq)(t.pushDevice.sessionId, job.sessionId) : undefined))
        .orderBy((0, drizzle_orm_1.desc)(t.pushDevice.createdAt))
        .limit(MAX_DEVICES);
    return { devices, quiet: job.category !== "test" && choices.quietNights };
}
/** Runs one push job. Throws only when every device failed for a reason worth retrying. */
async function deliverPush(deps, payload) {
    const job = pushInput.parse(payload);
    const now = deps.now();
    const me = { workspaceId: job.workspaceId, userId: job.userId };
    const planned = await (0, tx_1.withActor)(deps.db, me, (tx) => plan(tx, job, now));
    if (!planned)
        return { sent: 0, skipped: "not wanted or nothing new" };
    const targets = planned.devices.filter((d) => !(planned.quiet && (0, rules_1.isQuietHour)(d.timeZone, now)));
    if (!targets.length)
        return { sent: 0, skipped: planned.devices.length ? "quiet night" : "no devices" };
    const text = rules_1.PUSH_TEXT[job.category];
    const url = (0, rules_1.openPath)(job.category, job.conversationId);
    const urgent = job.category === "messages";
    const phones = targets.filter((d) => d.kind === "expo");
    const browsers = targets.filter((d) => d.kind === "web");
    const gone = [];
    const tickets = [];
    let sent = 0;
    let retry = 0;
    if (phones.length) {
        try {
            const results = await deps.transport.phones(phones.map((d) => ({ to: d.token, title: "iSchoolie", body: text, data: { url, category: job.category }, channelId: rules_1.CHANNEL[job.category], priority: urgent ? "high" : "default", ttl: TTL_SECONDS })));
            results.forEach((r, i) => {
                const device = phones[i];
                if (r.status === "ok") {
                    sent++;
                    tickets.push({ id: r.id, deviceId: device.id });
                }
                else if (r.error === "DeviceNotRegistered")
                    gone.push(device.id);
                else
                    log.warn(`A phone push was refused: ${r.error}`);
            });
        }
        catch {
            retry += phones.length;
        }
    }
    for (const d of browsers) {
        if (!d.p256dh || !d.auth) {
            gone.push(d.id);
            continue;
        }
        try {
            const r = await deps.transport.browser({ endpoint: d.token, p256dh: d.p256dh, auth: d.auth }, { title: "iSchoolie", body: text, url, tag: job.category }, { ttl: TTL_SECONDS, urgency: urgent ? "high" : "normal", topic: rules_1.CHANNEL[job.category] });
            if (r === "ok")
                sent++;
            else if (r === "gone")
                gone.push(d.id);
            else if (r === "retry")
                retry++;
            else
                log.warn("A browser push was refused");
        }
        catch {
            retry++;
        }
    }
    if (gone.length || tickets.length) {
        await (0, tx_1.withActor)(deps.db, me, async (tx) => {
            if (gone.length)
                await tx.delete(t.pushDevice).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.pushDevice.userId, job.userId), (0, drizzle_orm_1.inArray)(t.pushDevice.id, gone)));
            // Expo reports undeliverable phones (uninstalled app) a little later: check in 20 minutes.
            if (tickets.length)
                await (0, queue_1.addJob)(tx, queue_1.RECEIPTS_JOB, `push-receipts:${tickets[0].id}`, { ...me, tickets }, new Date(now + 20 * 60_000));
        });
    }
    if (retry && !sent)
        throw new Error("Push services unavailable; will try again");
    return { sent, skipped: null };
}
/** Forgets phones Expo says can't get pushes any more (the app was uninstalled or reset). */
async function checkPhoneReceipts(deps, payload) {
    const job = receiptsInput.parse(payload);
    const receipts = await deps.transport.phoneReceipts(job.tickets.map((x) => x.id));
    const gone = job.tickets.filter((x) => {
        const r = receipts[x.id];
        return r?.status === "error" && r.error === "DeviceNotRegistered";
    });
    const problems = [...new Set(Object.values(receipts).flatMap((r) => (r.status === "error" && r.error !== "DeviceNotRegistered" ? [r.error] : [])))];
    // e.g. InvalidCredentials: the Firebase key isn't uploaded to Expo (docs/NOTIFICATIONS.md).
    if (problems.length)
        log.warn(`Phone push problems reported by Expo: ${problems.join(", ")}`);
    if (gone.length)
        await (0, tx_1.withActor)(deps.db, { workspaceId: job.workspaceId, userId: job.userId }, (tx) => tx.delete(t.pushDevice).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.pushDevice.userId, job.userId), (0, drizzle_orm_1.inArray)(t.pushDevice.id, gone.map((x) => x.deviceId)))));
    return { removed: gone.length };
}
//# sourceMappingURL=deliver.js.map