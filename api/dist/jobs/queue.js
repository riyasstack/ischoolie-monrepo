"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BossJobSender = exports.QUEUES = exports.SCHEMA = void 0;
exports.installJobQueue = installJobQueue;
exports.createBoss = createBoss;
/**
 * Background jobs on pg-boss (Phase 5), replacing the old Job table runner, its Vercel Cron call
 * and the "run a few jobs after each response" trick.
 *
 * pg-boss keeps its queue in its own schema (pgboss) of the same database. The migrate script
 * installs or upgrades it as the owner role and creates our queues; the API then uses it as the
 * app role and never changes its tables' shape (migrate: false). A job is sent in the same
 * transaction as the change that needs it, so a scheduled post and its publication job are saved
 * together or not at all.
 */
const drizzle_orm_1 = require("drizzle-orm");
const pg_1 = require("pg");
const pg_boss_1 = require("pg-boss");
exports.SCHEMA = "pgboss";
const APP_ROLE = "ischoolie_app";
exports.QUEUES = {
    /** Publishes one scheduled post at its time. */
    publishScheduled: "publish-scheduled",
    /** Fetches one link card. */
    linkPreview: "link-preview",
    /** Every 15 minutes: abandoned uploads, expired sessions. */
    cleanup: "cleanup",
};
/** How each queue retries and how long finished jobs are kept. */
const QUEUE_OPTIONS = {
    // Up to 6 tries over about half an hour (the old runner: 5 attempts with backoff).
    "publish-scheduled": { retryLimit: 5, retryDelay: 15, retryBackoff: true, expireInSeconds: 300, deleteAfterSeconds: 30 * 86400 },
    "link-preview": { retryLimit: 2, retryDelay: 30, retryBackoff: true, expireInSeconds: 120, deleteAfterSeconds: 7 * 86400 },
    // One at a time; a missed run is simply done by the next one.
    cleanup: { policy: "singleton", retryLimit: 0, expireInSeconds: 600, deleteAfterSeconds: 7 * 86400 },
};
/**
 * Installs or upgrades pg-boss's tables and our queues, as the owner role, then lets the app role
 * use them (read and write jobs; never change their shape). Runs with the migrations.
 */
async function installJobQueue(url, ownerRole) {
    const boss = new pg_boss_1.PgBoss({ connectionString: url, schema: exports.SCHEMA, migrate: true, createSchema: true, supervise: false, schedule: false, max: 2, application_name: "ischoolie-migrate" });
    boss.on("error", () => undefined); // start() rejects with the same error
    await boss.start();
    try {
        for (const [name, options] of Object.entries(QUEUE_OPTIONS)) {
            const existing = await boss.getQueue(name);
            if (!existing) {
                await boss.createQueue(name, options);
                continue;
            }
            // pg-boss rejects updates containing policy, even if it has not changed.
            const { policy = "standard", ...mutable } = options;
            if (existing.policy !== policy)
                throw new Error("Unexpected queue policy for " + name);
            await boss.updateQueue(name, mutable);
        }
    }
    finally {
        await boss.stop({ graceful: false, close: true });
    }
    const c = new pg_1.Client({ connectionString: url, application_name: "ischoolie-migrate" });
    await c.connect();
    try {
        await c.query(`
      GRANT USAGE ON SCHEMA ${exports.SCHEMA} TO ${APP_ROLE};
      GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA ${exports.SCHEMA} TO ${APP_ROLE};
      GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA ${exports.SCHEMA} TO ${APP_ROLE};
      GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA ${exports.SCHEMA} TO ${APP_ROLE};
      ALTER DEFAULT PRIVILEGES FOR ROLE ${ownerRole} IN SCHEMA ${exports.SCHEMA} GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO ${APP_ROLE};
      ALTER DEFAULT PRIVILEGES FOR ROLE ${ownerRole} IN SCHEMA ${exports.SCHEMA} GRANT USAGE, SELECT ON SEQUENCES TO ${APP_ROLE};`);
    }
    finally {
        await c.end();
    }
}
/** The API's pg-boss, as the app role. Doesn't change the schema; `work` decides whether it runs jobs. */
function createBoss(url, opts) {
    return new pg_boss_1.PgBoss({
        connectionString: url,
        schema: exports.SCHEMA,
        migrate: false,
        createSchema: false,
        // Maintenance (expiring and deleting old jobs) and cron only where jobs are worked.
        supervise: opts.work,
        schedule: opts.work,
        max: 4,
        application_name: "ischoolie-jobs",
    });
}
class BossJobSender {
    boss;
    constructor(boss) {
        this.boss = boss;
    }
    async send(tx, queue, data, options = {}) {
        await this.boss.send(queue, data, { ...options, db: (0, pg_boss_1.fromDrizzle)(tx, drizzle_orm_1.sql) });
    }
}
exports.BossJobSender = BossJobSender;
//# sourceMappingURL=queue.js.map