"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PROBES = void 0;
exports.withTimeout = withTimeout;
exports.PROBES = Symbol("PROBES");
/** Rejects if the probe takes longer than `ms`. */
async function withTimeout(work, ms) {
    let timer;
    const timeout = new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error(`timed out after ${ms} ms`)), ms);
    });
    try {
        return await Promise.race([work, timeout]);
    }
    finally {
        clearTimeout(timer);
    }
}
//# sourceMappingURL=probes.js.map