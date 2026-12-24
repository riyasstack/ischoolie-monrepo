import type { Tx } from "../db/tx";
import type { NotificationGroupDTO, NotificationKind } from "@ischoolie/shared/types";
import { type ViewerGraph } from "./policy";
import type { Scope } from "./scope";
/** Dedupe keys: one notification per (event, actor, target), so retries never duplicate. */
export declare const dedupeKeys: {
    like: (actor: string, post: string) => string;
    repost: (actor: string, post: string) => string;
    reply: (post: string, recipient: string) => string;
    mention: (post: string, recipient: string) => string;
    quote: (post: string) => string;
    follow: (actor: string, recipient: string) => string;
    followRequest: (actor: string, recipient: string) => string;
    followAccepted: (actor: string, recipient: string) => string;
    subscribed: (post: string, recipient: string) => string;
};
/** Records an in-app notification for someone else (see the policy notes above). */
export declare function notify(db: Tx, ws: string, n: {
    recipientId: string;
    actorId: string;
    type: NotificationKind;
    postId?: string | null;
    dedupeKey: string;
}): Promise<void>;
/**
 * Takes back a notification this person's action caused (an unlike, an unfollow). The row is the
 * recipient's, so a database function does it: only notifications whose actor is the person asking.
 */
export declare function retractNotification(db: Tx, _ws: string, dedupeKey: string): Promise<void>;
export declare function listNotifications(s: Scope, opts: {
    tab: "all" | "mentions";
    cursor?: string | null;
}): Promise<{
    items: NotificationGroupDTO[];
    nextCursor: string | null;
}>;
export declare function unreadNotificationCount(s: Scope, g?: ViewerGraph): Promise<number>;
/**
 * Whether this person has an unread alert of these kinds, created since `since`, that their own
 * Alerts would show (mutes, muted words, filters and blocks applied). Push sends only if so.
 */
export declare function hasNewVisibleNotification(s: Scope, kinds: NotificationKind[], since: Date): Promise<boolean>;
export declare function markNotificationsRead(s: Scope, upTo?: string): Promise<void>;
