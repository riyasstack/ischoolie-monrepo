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
exports.RECEIPTS_JOB = exports.PUSH_JOB = void 0;
exports.addJob = addJob;
exports.queuePush = queuePush;
exports.queueTestPush = queueTestPush;
/**
 * Queues a push as a background job in the same transaction as what caused it: if that is undone
 * (an error, a rollback), no push is sent. The jobs worker (jobs/worker.ts) sends it within seconds.
 *
 * The job key holds a time slot, so each person gets at most one push per window for a category
 * (one per conversation for messages): a burst of cheers makes one "new activity" push, not twenty.
 * What happens later in the same window, after that push has gone, gets one follow-up at the
 * window's end, sent only if it's still unread then (say they read the chat, then a new message
 * came). What happens before the push has gone is simply part of it.
 */
const node_crypto_1 = require("node:crypto");
const drizzle_orm_1 = require("drizzle-orm");
const t = __importStar(require("../db/schema"));
const rules_1 = require("./rules");
exports.PUSH_JOB = "push";
exports.RECEIPTS_JOB = "push_receipts";
/** Adds a job unless one with this key exists. True when added. */
async function addJob(tx, type, uniqueKey, payload, runAt, maxAttempts = 3) {
    const r = await tx
        .insert(t.job)
        .values({ id: (0, node_crypto_1.randomUUID)().replace(/-/g, ""), type, uniqueKey, payload, runAt, maxAttempts })
        .onConflictDoNothing();
    return (r.rowCount ?? 0) > 0;
}
async function queuePush(tx, p, nowMs = Date.now()) {
    const window = rules_1.WINDOW_SECONDS[p.category] * 1000;
    const slot = window ? String(Math.floor(nowMs / window)) : (p.dedupe ?? String(nowMs));
    const scope = p.category === "messages" ? (p.conversationId ?? "") : "";
    const key = `push:${p.workspaceId}:${p.userId}:${p.category}:${scope}:${slot}`;
    const payload = { workspaceId: p.workspaceId, userId: p.userId, category: p.category, ...(p.conversationId ? { conversationId: p.conversationId } : {}), since: new Date(nowMs).toISOString() };
    if ((await addJob(tx, exports.PUSH_JOB, key, payload, new Date(nowMs))) || !window)
        return;
    // The window's push hasn't gone yet: it will include this. Locking its row makes the worker
    // wait until this transaction is done, so it can't miss what this one adds.
    const waiting = await tx
        .update(t.job)
        .set({ runAt: (0, drizzle_orm_1.sql) `${t.job.runAt}` })
        .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.job.uniqueKey, key), (0, drizzle_orm_1.eq)(t.job.status, "QUEUED")));
    if (waiting.rowCount)
        return;
    // It has gone: one follow-up at the window's end covers this and anything else until then.
    await addJob(tx, exports.PUSH_JOB, `${key}:more`, payload, new Date((Number(slot) + 1) * window));
}
/** A test push to the devices of one session (Settings, "Send a test alert"). */
async function queueTestPush(tx, p, nowMs = Date.now()) {
    await addJob(tx, exports.PUSH_JOB, `push-test:${p.sessionId}:${Math.floor(nowMs / 30_000)}`, { workspaceId: p.workspaceId, userId: p.userId, category: "test", sessionId: p.sessionId, since: new Date(nowMs).toISOString() }, new Date(nowMs));
}
//# sourceMappingURL=queue.js.map