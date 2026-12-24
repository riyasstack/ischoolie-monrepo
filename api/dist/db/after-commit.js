"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.afterCommit = afterCommit;
exports.collectAfterCommit = collectAfterCommit;
/**
 * Work that must wait until the request's transaction has committed, such as telling people
 * "something changed" (social/realtime.ts). If the event went out before the commit, a phone
 * could re-read too early and miss the change; if the transaction rolls back, nothing goes out.
 *
 * withActor() (db/tx.ts) collects these for the transaction it runs. Outside one, the work runs
 * at once.
 */
const node_async_hooks_1 = require("node:async_hooks");
const common_1 = require("@nestjs/common");
const pending = new node_async_hooks_1.AsyncLocalStorage();
const log = new common_1.Logger("after-commit");
/** Runs `fn` once the surrounding transaction has committed (now, outside one). Never throws. */
function afterCommit(fn) {
    const queue = pending.getStore();
    if (queue)
        queue.push(fn);
    else
        safely(fn);
}
/** Runs `work`, then everything it queued with afterCommit, only if `work` succeeded. */
async function collectAfterCommit(work) {
    // A transaction inside another: the outer one decides.
    if (pending.getStore())
        return work();
    const queue = [];
    const result = await pending.run(queue, work);
    for (const fn of queue)
        safely(fn);
    return result;
}
function safely(fn) {
    try {
        fn();
    }
    catch (e) {
        log.warn(`after-commit work failed: ${e instanceof Error ? e.message : String(e)}`);
    }
}
//# sourceMappingURL=after-commit.js.map