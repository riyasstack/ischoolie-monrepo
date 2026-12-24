/**
 * Push alerts (docs/NOTIFICATIONS.md): the new API only, so this file has no copy in web/src/shared
 * (scripts/check-shared-copy.mjs).
 */
import { z } from "zod";
/** PUT /v1/me/push/device: turn push on for the phone or browser you're using. */
export declare const pushDeviceSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    kind: z.ZodLiteral<"expo">;
    token: z.ZodString;
    timeZone: z.ZodString;
}, z.core.$strip>, z.ZodObject<{
    kind: z.ZodLiteral<"web">;
    endpoint: z.ZodString;
    keys: z.ZodObject<{
        p256dh: z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>;
        auth: z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>;
    }, z.core.$strip>;
    timeZone: z.ZodString;
}, z.core.$strip>], "kind">;
/** PATCH /v1/me/push/settings: any of these. */
export declare const pushSettingsSchema: z.ZodObject<{
    messages: z.ZodOptional<z.ZodBoolean>;
    replies: z.ZodOptional<z.ZodBoolean>;
    postAlerts: z.ZodOptional<z.ZodBoolean>;
    school: z.ZodOptional<z.ZodBoolean>;
    activity: z.ZodOptional<z.ZodBoolean>;
    quietNights: z.ZodOptional<z.ZodBoolean>;
}, z.core.$strict>;
/** What a push alert is about. Each can be turned off; Android shows each as its own channel. */
export type PushCategory = "messages" | "replies" | "postAlerts" | "school" | "activity";
/** GET /v1/me/push: your push alerts (docs/NOTIFICATIONS.md). */
export interface PushSettingsDTO {
    /** Which alerts are pushed: your choice, or the default for your age. */
    categories: Record<PushCategory, boolean>;
    /** No pushes from 10 pm to 7 am, in each device's own time. */
    quietNights: boolean;
    /** Under 18: activity starts off and quiet nights on, until you change them. */
    under18: boolean;
    /** The phones and browsers your alerts go to. `here`: the one making this request. */
    devices: {
        id: string;
        kind: "expo" | "web";
        createdAt: string;
        here: boolean;
    }[];
    /** The server's public Web Push key; null when browser push isn't set up on the server. */
    webPushKey: string | null;
}
