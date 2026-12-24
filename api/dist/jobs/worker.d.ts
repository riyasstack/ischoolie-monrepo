import type { Db } from "../db/client";
import type { FileStorage } from "../social/storage";
import { type PushJobDeps } from "../push/deliver";
/** The author and workspace were recorded by the server, never supplied by the client. */
export declare function publishScheduled(db: Db, input: unknown): Promise<"FAILED" | "PUBLISHED" | "skipped">;
/** Consume the transactional Job table during coexistence. Leave pre-migration
 * schedules without an actor for the existing runner until they are backfilled. Push jobs
 * (push/queue.ts) are taken only by a worker that can send them. */
export declare function runNext(db: Db, storage: FileStorage, push?: PushJobDeps): Promise<boolean>;
export declare function startWorker(db: Db, storage: FileStorage, push?: PushJobDeps): () => Promise<void>;
