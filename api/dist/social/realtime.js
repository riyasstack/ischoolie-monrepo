"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.realtimeOn = exports.REALTIME_TYPES = void 0;
exports.wirePayload = wirePayload;
exports.setRealtimeSink = setRealtimeSink;
exports.publish = publish;
/**
 * Live updates ("you have a new message"). Services call publish() inside their transaction; the
 * event goes out only after the transaction commits (db/after-commit.ts), so whoever hears it and
 * re-reads always finds the change, and a rolled-back change is never announced.
 *
 * Events carry ids only, never content. Apps re-read through the normal API, which checks access
 * as always, so an event can't leak anything. The Socket.IO server (realtime/server.ts) delivers
 * them; until it's attached (tests, scripts) publish() does nothing and the apps keep polling.
 */
const after_commit_1 = require("../db/after-commit");
exports.REALTIME_TYPES = ["notification", "message", "conversation", "read", "typing"];
/** What an app receives: ids only. */
function wirePayload(e) {
    if (e.type === "notification")
        return {};
    if (e.type === "typing")
        return { conversationId: e.conversationId, from: e.from };
    return { conversationId: e.conversationId };
}
let sink = null;
/** Set by the realtime server when it starts; null turns live updates off. */
function setRealtimeSink(fn) {
    sink = fn;
}
/** Whether live updates are on (the session tells the apps, which then connect). */
const realtimeOn = () => sink !== null;
exports.realtimeOn = realtimeOn;
async function publish(event) {
    if (!event.users.length)
        return;
    (0, after_commit_1.afterCommit)(() => sink?.(event));
}
//# sourceMappingURL=realtime.js.map