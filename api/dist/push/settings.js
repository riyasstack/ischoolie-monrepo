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
exports.getPushSettings = getPushSettings;
exports.registerDevice = registerDevice;
exports.removeThisDevice = removeThisDevice;
exports.removeDevice = removeDevice;
exports.updatePushSettings = updatePushSettings;
exports.sendTestPush = sendTestPush;
/**
 * Push alerts in Settings (routes in push.controller.ts): turn them on or off for the phone or
 * browser you're using, choose what is pushed, quiet nights, and a test push to this device.
 *
 * A device is tied to the sign-in session that turned it on: signing out (or the session ending)
 * deletes it, so a shared phone or browser never gets the last person's alerts. Registering goes
 * through rls.claim_push_device (migration 0009), which also takes the device over from anyone
 * else who had it, without letting this API read or change other people's devices.
 */
const drizzle_orm_1 = require("drizzle-orm");
const age_1 = require("../accounts/age");
const sessions_service_1 = require("../auth/sessions.service");
const tokens_1 = require("../auth/tokens");
const api_error_1 = require("../common/api-error");
const t = __importStar(require("../db/schema"));
const queue_1 = require("./queue");
const rules_1 = require("./rules");
const web_push_1 = require("./web-push");
const FALLBACK_ZONE = "Asia/Kolkata";
const under18 = (s) => {
    const age = s.ctx.profile?.age;
    return age != null && age < age_1.ADULT_AGE;
};
function sessionOf(s) {
    if (!s.ctx.session || !s.ctx.userId)
        throw (0, api_error_1.signInRequired)();
    return s.ctx.session.id;
}
async function getPushSettings(s, config, now) {
    const me = s.ctx.actor.id;
    const [row] = await s.tx.select().from(t.pushSettings).where((0, drizzle_orm_1.eq)(t.pushSettings.userId, me)).limit(1);
    const choices = (0, rules_1.effectiveChoices)(row, under18(s));
    // Only devices whose sign-in is still live: an ended session's device gets nothing.
    const devices = await s.tx
        .select({ id: t.pushDevice.id, kind: t.pushDevice.kind, createdAt: t.pushDevice.createdAt, sessionId: t.pushDevice.sessionId })
        .from(t.pushDevice)
        .innerJoin(t.apiSession, (0, drizzle_orm_1.eq)(t.apiSession.id, t.pushDevice.sessionId))
        .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.pushDevice.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.eq)(t.pushDevice.userId, me), (0, drizzle_orm_1.gt)(t.apiSession.expiresAt, (0, sessions_service_1.toDb)(now))))
        .orderBy((0, drizzle_orm_1.desc)(t.pushDevice.createdAt));
    return {
        categories: choices.categories,
        quietNights: choices.quietNights,
        under18: under18(s),
        devices: devices.map((d) => ({
            id: d.id,
            kind: d.kind === "web" ? "web" : "expo",
            createdAt: new Date((0, sessions_service_1.fromDb)(d.createdAt)).toISOString(),
            here: d.sessionId === s.ctx.session?.id,
        })),
        webPushKey: config.webPush?.keys.publicKey ?? null,
    };
}
/** Turns push on for the phone or browser making this request (or refreshes its token). */
async function registerDevice(s, input, config, now) {
    const session = sessionOf(s);
    await s.limit(`pushdevice:${s.ctx.actor.id}`, 30, 3600, "Too many tries. Wait a while and try again.");
    const zone = (0, rules_1.isTimeZone)(input.timeZone) ? input.timeZone : FALLBACK_ZONE;
    let token;
    let p256dh = null;
    let auth = null;
    if (input.kind === "web") {
        if (!config.webPush)
            throw new api_error_1.ApiError("SERVICE_UNAVAILABLE", "Browser alerts aren't set up on this server yet.");
        // Only real push services: the server sends to this address, so it must not be anything else.
        if (!(0, web_push_1.isPushService)(input.endpoint))
            throw (0, api_error_1.invalid)("This browser's push service isn't supported. Try Chrome, Edge, Firefox or Safari.");
        token = input.endpoint;
        p256dh = input.keys.p256dh;
        auth = input.keys.auth;
    }
    else {
        token = input.token;
    }
    await s.tx.execute((0, drizzle_orm_1.sql) `SELECT rls.claim_push_device(${(0, tokens_1.newId)()}, ${session}, ${input.kind}, ${token}, ${p256dh}, ${auth}, ${zone})`);
    return getPushSettings(s, config, now);
}
/** Turns push off for the phone or browser making this request. */
async function removeThisDevice(s, config, now) {
    const session = sessionOf(s);
    await s.tx.delete(t.pushDevice).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.pushDevice.userId, s.ctx.actor.id), (0, drizzle_orm_1.eq)(t.pushDevice.sessionId, session)));
    return getPushSettings(s, config, now);
}
/** Stops alerts to one of your other phones or browsers. */
async function removeDevice(s, id, config, now) {
    sessionOf(s);
    await s.tx.delete(t.pushDevice).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.pushDevice.userId, s.ctx.actor.id), (0, drizzle_orm_1.eq)(t.pushDevice.id, id)));
    return getPushSettings(s, config, now);
}
async function updatePushSettings(s, patch, config, now) {
    sessionOf(s);
    const updatedAt = (0, sessions_service_1.toDb)(now);
    await s.tx
        .insert(t.pushSettings)
        .values({ userId: s.ctx.actor.id, workspaceId: s.ctx.workspace.id, ...patch, updatedAt })
        .onConflictDoUpdate({ target: t.pushSettings.userId, set: { ...patch, updatedAt } });
    return getPushSettings(s, config, now);
}
/** Sends a test alert to this device only (it arrives within a few seconds). */
async function sendTestPush(s, now) {
    const session = sessionOf(s);
    const [device] = await s.tx
        .select({ id: t.pushDevice.id })
        .from(t.pushDevice)
        .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.pushDevice.userId, s.ctx.actor.id), (0, drizzle_orm_1.eq)(t.pushDevice.sessionId, session)))
        .limit(1);
    if (!device)
        throw (0, api_error_1.invalid)("Turn on alerts on this device first.");
    await s.limit(`pushtest:${s.ctx.actor.id}`, 3, 600, "You've sent a few tests already. Try again in a few minutes.");
    await (0, queue_1.queueTestPush)(s.tx, { workspaceId: s.ctx.workspace.id, userId: s.ctx.actor.id, sessionId: session }, now);
    return { queued: true };
}
//# sourceMappingURL=settings.js.map