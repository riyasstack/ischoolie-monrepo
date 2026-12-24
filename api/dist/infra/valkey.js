"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.valkeyProbe = void 0;
exports.createValkey = createValkey;
/**
 * Valkey connection (rate limits from Phase 3, Socket.IO from Phase 6). Valkey speaks the Redis
 * protocol, so the Redis client library works with it.
 */
const common_1 = require("@nestjs/common");
const ioredis_1 = require("ioredis");
const log = new common_1.Logger("valkey");
function createValkey(valkeyUrl) {
    const client = new ioredis_1.Redis(valkeyUrl, {
        lazyConnect: true,
        connectTimeout: 5_000,
        // Fail fast while Valkey is down instead of queueing commands without limit.
        enableOfflineQueue: false,
        maxRetriesPerRequest: 1,
        connectionName: "ischoolie-api",
    });
    // Without a listener the client prints a stack trace for every failed reconnect attempt. Log one
    // short line per new problem instead (the client already removes passwords from its errors), and
    // one when the connection is back. /v1/health reports the state too.
    let lastProblem = "";
    client.on("error", (err) => {
        if (err.message === lastProblem)
            return;
        lastProblem = err.message;
        log.warn(`connection problem: ${err.message}`);
    });
    client.on("ready", () => {
        if (lastProblem)
            log.log("connection restored");
        lastProblem = "";
    });
    return client;
}
const valkeyProbe = (valkey) => ({
    name: "valkey",
    check: async () => {
        const reply = await valkey.ping();
        if (reply !== "PONG")
            throw new Error("unexpected reply");
    },
});
exports.valkeyProbe = valkeyProbe;
//# sourceMappingURL=valkey.js.map