"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.pushSettingsSchema = exports.pushDeviceSchema = void 0;
/**
 * Push alerts (docs/NOTIFICATIONS.md): the new API only, so this file has no copy in web/src/shared
 * (scripts/check-shared-copy.mjs).
 */
const zod_1 = require("zod");
/** Base64url without padding (browsers may add "="), of exactly `bytes` bytes. */
const base64url = (bytes) => zod_1.z
    .string()
    .max(200)
    .transform((s) => s.replace(/=+$/, ""))
    .refine((s) => /^[A-Za-z0-9_-]+$/.test(s) && s.length === Math.ceil((bytes * 4) / 3), `must be ${bytes} bytes in base64url`);
/** An IANA time zone name, as the device reports it (Asia/Kolkata). Checked again on the server. */
const timeZone = zod_1.z.string().min(1).max(64).regex(/^[A-Za-z0-9_+\-/]+$/);
/** PUT /v1/me/push/device: turn push on for the phone or browser you're using. */
exports.pushDeviceSchema = zod_1.z.discriminatedUnion("kind", [
    zod_1.z.object({ kind: zod_1.z.literal("expo"), token: zod_1.z.string().regex(/^Expo(nent)?PushToken\[[A-Za-z0-9_-]{8,200}\]$/, "not an Expo push token"), timeZone }),
    zod_1.z.object({
        kind: zod_1.z.literal("web"),
        endpoint: zod_1.z.string().max(1024).refine((u) => URL.canParse(u) && new URL(u).protocol === "https:", "must be an https address"),
        keys: zod_1.z.object({ p256dh: base64url(65), auth: base64url(16) }),
        timeZone,
    }),
]);
/** PATCH /v1/me/push/settings: any of these. */
exports.pushSettingsSchema = zod_1.z
    .object({
    messages: zod_1.z.boolean(),
    replies: zod_1.z.boolean(),
    postAlerts: zod_1.z.boolean(),
    school: zod_1.z.boolean(),
    activity: zod_1.z.boolean(),
    quietNights: zod_1.z.boolean(),
})
    .partial()
    .strict()
    .refine((o) => Object.keys(o).length > 0, "Nothing to change.");
//# sourceMappingURL=push.js.map