"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.QUIET_UNTIL = exports.QUIET_FROM = exports.WINDOW_SECONDS = exports.CHANNEL = exports.PUSH_TEXT = exports.KINDS = exports.PUSH_CATEGORIES = void 0;
exports.categoryOf = categoryOf;
exports.effectiveChoices = effectiveChoices;
exports.isQuietHour = isQuietHour;
exports.isTimeZone = isTimeZone;
exports.openPath = openPath;
exports.PUSH_CATEGORIES = ["messages", "replies", "postAlerts", "school", "activity"];
/** Which alert kinds each category covers ("messages" are direct messages, not alerts). */
exports.KINDS = {
    replies: ["REPLY", "MENTION", "QUOTE"],
    postAlerts: ["SUBSCRIBED_POST"],
    school: ["INSTITUTION"],
    activity: ["LIKE", "REPOST", "FOLLOW", "FOLLOW_REQUEST", "FOLLOW_ACCEPTED"],
};
function categoryOf(kind) {
    for (const c of Object.keys(exports.KINDS))
        if (exports.KINDS[c].includes(kind))
            return c;
    return "activity";
}
/** The whole text of a push. Nothing else is shown. */
exports.PUSH_TEXT = {
    messages: "You have a new message",
    replies: "New reply or mention",
    postAlerts: "New post from someone you get alerts for",
    school: "New notice from your school",
    activity: "You have new activity",
    test: "Push alerts are working on this device",
};
/**
 * The Android notification channel (made by the app, CHANNELS in app/src/lib/push.ts) for each
 * category. Test alerts use "Other alerts", which pops up with a sound, so they're easy to see.
 */
exports.CHANNEL = {
    messages: "messages",
    replies: "replies",
    postAlerts: "post-alerts",
    school: "school",
    activity: "activity",
    test: "other",
};
/**
 * At most one push per this many seconds: per conversation for messages, per person otherwise.
 * 0: every school notice gets its own push. Alerts always arrive in the app in full.
 */
exports.WINDOW_SECONDS = { messages: 60, replies: 120, postAlerts: 300, school: 0, activity: 600 };
/**
 * Someone's choices, with "not chosen" filled in for their age: under-18s start with activity
 * alerts (cheers, shares, follows) off and quiet nights on. Everything else starts on.
 */
function effectiveChoices(row, under18) {
    return {
        categories: {
            messages: row?.messages ?? true,
            replies: row?.replies ?? true,
            postAlerts: row?.postAlerts ?? true,
            school: row?.school ?? true,
            activity: row?.activity ?? !under18,
        },
        quietNights: row?.quietNights ?? under18,
    };
}
exports.QUIET_FROM = 22;
exports.QUIET_UNTIL = 7;
/** Whether it's night (10 pm to 7 am) where the device is. Unknown zones count as India's. */
function isQuietHour(timeZone, nowMs) {
    const hourIn = (zone) => Number(new Intl.DateTimeFormat("en-GB", { timeZone: zone, hour: "2-digit", hourCycle: "h23" }).format(nowMs));
    let hour;
    try {
        hour = hourIn(timeZone);
    }
    catch {
        hour = hourIn("Asia/Kolkata");
    }
    return hour >= exports.QUIET_FROM || hour < exports.QUIET_UNTIL;
}
function isTimeZone(zone) {
    try {
        new Intl.DateTimeFormat("en", { timeZone: zone });
        return true;
    }
    catch {
        return false;
    }
}
/** Where tapping the alert leads (a path in the app and on the website). Ids only. */
function openPath(category, conversationId) {
    if (category === "messages" && conversationId)
        return `/messages/${conversationId}`;
    if (category === "test")
        return "/settings/notifications";
    return "/notifications";
}
//# sourceMappingURL=rules.js.map