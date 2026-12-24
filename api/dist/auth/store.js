"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MemoryStore = exports.ValkeyStore = exports.STORE = void 0;
exports.STORE = Symbol("STORE");
class ValkeyStore {
    valkey;
    constructor(valkey) {
        this.valkey = valkey;
    }
    async put(key, value, ttlSeconds) {
        await this.valkey.set(key, value, "EX", ttlSeconds);
    }
    async take(key) {
        return this.valkey.getdel(key);
    }
    async hit(key, windowSeconds) {
        // One round trip, atomic: the first hit of a window also starts its timer.
        const res = await this.valkey.multi().incr(key).expire(key, windowSeconds, "NX").exec();
        const count = res?.[0]?.[1];
        if (typeof count !== "number")
            throw new Error("rate-limit counter unavailable");
        return count;
    }
}
exports.ValkeyStore = ValkeyStore;
/** For tests: the same behaviour in memory. */
class MemoryStore {
    now;
    values = new Map();
    constructor(now = Date.now) {
        this.now = now;
    }
    live(key) {
        const v = this.values.get(key);
        if (v && v.until <= this.now())
            this.values.delete(key);
        return this.values.get(key);
    }
    async put(key, value, ttlSeconds) {
        this.values.set(key, { value, until: this.now() + ttlSeconds * 1000 });
    }
    async take(key) {
        const v = this.live(key);
        this.values.delete(key);
        return v?.value ?? null;
    }
    async hit(key, windowSeconds) {
        const v = this.live(key);
        const count = (v ? Number(v.value) : 0) + 1;
        this.values.set(key, { value: String(count), until: v?.until ?? this.now() + windowSeconds * 1000 });
        return count;
    }
}
exports.MemoryStore = MemoryStore;
//# sourceMappingURL=store.js.map