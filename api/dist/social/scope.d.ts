import type { Ctx } from "../auth/access";
import { RateLimiter } from "../auth/rate-limit";
import type { Db } from "../db/client";
import { type Lookups, type Tx } from "../db/tx";
export interface Scope {
    tx: Tx;
    ctx: Ctx;
    /** The old app's rateLimit(key, limit, windowSec, message): counted in Valkey now. */
    limit: (key: string, limit: number, windowSec: number, message?: string) => Promise<void>;
}
export declare class Runner {
    private readonly db;
    private readonly limiter;
    constructor(db: Db, limiter: RateLimiter);
    run<T>(ctx: Ctx, work: (s: Scope) => Promise<T>, lookups?: Lookups): Promise<T>;
}
