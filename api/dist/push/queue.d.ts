import type { PushCategory } from "@ischoolie/shared/push";
import type { Tx } from "../db/tx";
export declare const PUSH_JOB = "push";
export declare const RECEIPTS_JOB = "push_receipts";
/** Adds a job unless one with this key exists. True when added. */
export declare function addJob(tx: Tx, type: string, uniqueKey: string, payload: object, runAt: Date, maxAttempts?: number): Promise<boolean>;
export interface PushRequest {
    workspaceId: string;
    userId: string;
    category: PushCategory;
    /** Messages: the conversation (one push per conversation per window). */
    conversationId?: string;
    /** Categories without a window (school notices): what makes this push unique. */
    dedupe?: string;
}
export declare function queuePush(tx: Tx, p: PushRequest, nowMs?: number): Promise<void>;
/** A test push to the devices of one session (Settings, "Send a test alert"). */
export declare function queueTestPush(tx: Tx, p: {
    workspaceId: string;
    userId: string;
    sessionId: string;
}, nowMs?: number): Promise<void>;
