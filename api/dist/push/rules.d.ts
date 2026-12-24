/**
 * What a push alert says, when it may be sent and to whom (docs/NOTIFICATIONS.md).
 *
 * Push services (Google, Apple, Mozilla, Microsoft, Expo) and lock screens see a push, so it never
 * carries a name, a post or a message: only a generic line and ids. The app fetches the rest
 * through the signed-in API.
 */
import type { PushCategory } from "@ischoolie/shared/push";
import type { NotificationKind } from "@ischoolie/shared/types";
export declare const PUSH_CATEGORIES: readonly ["messages", "replies", "postAlerts", "school", "activity"];
/** Which alert kinds each category covers ("messages" are direct messages, not alerts). */
export declare const KINDS: Record<Exclude<PushCategory, "messages">, NotificationKind[]>;
export declare function categoryOf(kind: NotificationKind): Exclude<PushCategory, "messages">;
/** The whole text of a push. Nothing else is shown. */
export declare const PUSH_TEXT: Record<PushCategory | "test", string>;
/**
 * The Android notification channel (made by the app, CHANNELS in app/src/lib/push.ts) for each
 * category. Test alerts use "Other alerts", which pops up with a sound, so they're easy to see.
 */
export declare const CHANNEL: Record<PushCategory | "test", string>;
/**
 * At most one push per this many seconds: per conversation for messages, per person otherwise.
 * 0: every school notice gets its own push. Alerts always arrive in the app in full.
 */
export declare const WINDOW_SECONDS: Record<PushCategory, number>;
export interface StoredChoices {
    messages: boolean | null;
    replies: boolean | null;
    postAlerts: boolean | null;
    school: boolean | null;
    activity: boolean | null;
    quietNights: boolean | null;
}
/**
 * Someone's choices, with "not chosen" filled in for their age: under-18s start with activity
 * alerts (cheers, shares, follows) off and quiet nights on. Everything else starts on.
 */
export declare function effectiveChoices(row: Partial<StoredChoices> | undefined, under18: boolean): {
    categories: {
        messages: boolean;
        replies: boolean;
        postAlerts: boolean;
        school: boolean;
        activity: boolean;
    };
    quietNights: boolean;
};
export declare const QUIET_FROM = 22;
export declare const QUIET_UNTIL = 7;
/** Whether it's night (10 pm to 7 am) where the device is. Unknown zones count as India's. */
export declare function isQuietHour(timeZone: string, nowMs: number): boolean;
export declare function isTimeZone(zone: string): boolean;
/** Where tapping the alert leads (a path in the app and on the website). Ids only. */
export declare function openPath(category: PushCategory | "test", conversationId?: string): string;
