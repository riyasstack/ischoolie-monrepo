/**
 * Short-lived server-side state, kept in Valkey: sign-in flows in progress and rate-limit
 * counters. Shared by every API process, gone after its time limit.
 */
import type { Redis } from "ioredis";
export interface KeyValueStore {
    /** Saves a value for `ttlSeconds`. */
    put(key: string, value: string, ttlSeconds: number): Promise<void>;
    /** Reads and deletes a value in one step (so it can be used only once). */
    take(key: string): Promise<string | null>;
    /** Counts one more event in the current window of `windowSeconds`; returns the count. */
    hit(key: string, windowSeconds: number): Promise<number>;
}
export declare const STORE: unique symbol;
export declare class ValkeyStore implements KeyValueStore {
    private readonly valkey;
    constructor(valkey: Redis);
    put(key: string, value: string, ttlSeconds: number): Promise<void>;
    take(key: string): Promise<string | null>;
    hit(key: string, windowSeconds: number): Promise<number>;
}
/** For tests: the same behaviour in memory. */
export declare class MemoryStore implements KeyValueStore {
    private readonly now;
    private readonly values;
    constructor(now?: () => number);
    private live;
    put(key: string, value: string, ttlSeconds: number): Promise<void>;
    take(key: string): Promise<string | null>;
    hit(key: string, windowSeconds: number): Promise<number>;
}
