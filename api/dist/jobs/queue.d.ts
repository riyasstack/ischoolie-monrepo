import { PgBoss } from "pg-boss";
import type { Tx } from "../db/tx";
export declare const SCHEMA = "pgboss";
export declare const QUEUES: {
    /** Publishes one scheduled post at its time. */
    readonly publishScheduled: "publish-scheduled";
    /** Fetches one link card. */
    readonly linkPreview: "link-preview";
    /** Every 15 minutes: abandoned uploads, expired sessions. */
    readonly cleanup: "cleanup";
};
export type QueueName = (typeof QUEUES)[keyof typeof QUEUES];
/**
 * Installs or upgrades pg-boss's tables and our queues, as the owner role, then lets the app role
 * use them (read and write jobs; never change their shape). Runs with the migrations.
 */
export declare function installJobQueue(url: string, ownerRole: string): Promise<void>;
/** The API's pg-boss, as the app role. Doesn't change the schema; `work` decides whether it runs jobs. */
export declare function createBoss(url: string, opts: {
    work: boolean;
}): PgBoss;
/** What request code uses: send a job as part of the current transaction. */
export interface JobSender {
    send(tx: Tx, queue: QueueName, data: object, options?: {
        startAfter?: Date;
        singletonKey?: string;
    }): Promise<void>;
}
export declare class BossJobSender implements JobSender {
    private readonly boss;
    constructor(boss: PgBoss);
    send(tx: Tx, queue: QueueName, data: object, options?: {
        startAfter?: Date;
        singletonKey?: string;
    }): Promise<void>;
}
