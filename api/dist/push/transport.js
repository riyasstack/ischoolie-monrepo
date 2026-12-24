"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.HttpPushTransport = exports.PUSH_CONFIG = void 0;
/**
 * Sending: phones through Expo's push service (which hands Android pushes to Google's FCM), browsers
 * straight to their push service. Nothing here touches the database; deliver.ts decides what to
 * send and to which devices. Tests swap this for a fake.
 */
const web_push_1 = require("./web-push");
exports.PUSH_CONFIG = Symbol("PUSH_CONFIG");
const EXPO_SEND = "https://exp.host/--/api/v2/push/send";
const EXPO_RECEIPTS = "https://exp.host/--/api/v2/push/getReceipts";
/** Expo's error code for one message, without anything else it says (it may echo the token). */
const errorCode = (x) => (typeof x?.details?.error === "string" ? x.details.error : "Unknown");
class HttpPushTransport {
    config;
    now;
    constructor(config, now = Date.now) {
        this.config = config;
        this.now = now;
    }
    expoHeaders() {
        return { accept: "application/json", "content-type": "application/json", ...(this.config.expoAccessToken ? { authorization: `Bearer ${this.config.expoAccessToken}` } : {}) };
    }
    async phones(messages) {
        if (!messages.length)
            return [];
        const res = await fetch(EXPO_SEND, { method: "POST", headers: this.expoHeaders(), body: JSON.stringify(messages), signal: AbortSignal.timeout(15_000) });
        if (res.status === 429 || res.status >= 500)
            throw new Error(`Expo push service unavailable (${res.status})`);
        const json = (await res.json().catch(() => null));
        if (!res.ok || !Array.isArray(json?.data) || json.data.length !== messages.length)
            return messages.map(() => ({ status: "error", error: `Refused (${res.status})` }));
        return json.data.map((t) => (t.status === "ok" && typeof t.id === "string" ? { status: "ok", id: t.id } : { status: "error", error: errorCode(t) }));
    }
    async phoneReceipts(ids) {
        if (!ids.length)
            return {};
        const res = await fetch(EXPO_RECEIPTS, { method: "POST", headers: this.expoHeaders(), body: JSON.stringify({ ids }), signal: AbortSignal.timeout(15_000) });
        if (!res.ok)
            throw new Error(`Expo receipts unavailable (${res.status})`);
        const json = (await res.json().catch(() => null));
        const out = {};
        for (const [id, r] of Object.entries(json?.data ?? {}))
            out[id] = r.status === "ok" ? { status: "ok" } : { status: "error", error: errorCode(r) };
        return out;
    }
    async browser(target, payload, options) {
        const web = this.config.webPush;
        if (!web)
            return "failed";
        // Checked when the browser signed up too; checked again right before the call.
        if (!(0, web_push_1.isPushService)(target.endpoint))
            return "gone";
        let body;
        try {
            body = (0, web_push_1.encryptForBrowser)(Buffer.from(JSON.stringify(payload)), target);
        }
        catch {
            return "gone";
        }
        const res = await fetch(target.endpoint, {
            method: "POST",
            redirect: "error",
            signal: AbortSignal.timeout(10_000),
            headers: {
                authorization: (0, web_push_1.vapidAuthorization)(target.endpoint, web.keys, web.subject, this.now()),
                "content-encoding": "aes128gcm",
                "content-type": "application/octet-stream",
                ttl: String(options.ttl),
                urgency: options.urgency,
                topic: options.topic,
            },
            body: new Uint8Array(body),
        });
        if (res.status === 404 || res.status === 410)
            return "gone";
        if (res.status === 429 || res.status >= 500)
            return "retry";
        return res.ok ? "ok" : "failed";
    }
}
exports.HttpPushTransport = HttpPushTransport;
//# sourceMappingURL=transport.js.map