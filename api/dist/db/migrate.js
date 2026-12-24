"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MIGRATIONS_FOLDER = void 0;
exports.runMigrations = runMigrations;
/**
 * Applies pending migrations from api/drizzle/, as the owner role and never as anything else.
 *
 *   pnpm --filter @ischoolie/api db:migrate          (development, reads ../.env)
 *   node dist/db/migrate.js                           (servers, after a backup: Phase 9)
 *
 * Needs MIGRATION_DATABASE_URL (the ischoolie_owner role) and DATABASE_OWNER_ROLE. All pending
 * migrations run in one transaction: either all of them apply or none does. Then the job queue
 * (pg-boss) is installed or upgraded in its own schema, pgboss. A lock stops two
 * deploys from migrating at the same time. The API itself never runs migrations.
 */
const node_path_1 = require("node:path");
const pg_1 = require("pg");
const node_postgres_1 = require("drizzle-orm/node-postgres");
const migrator_1 = require("drizzle-orm/node-postgres/migrator");
const queue_1 = require("../jobs/queue");
exports.MIGRATIONS_FOLDER = (0, node_path_1.join)(__dirname, "..", "..", "drizzle");
const LOCK_KEY = "ischoolie-migrations";
async function runMigrations(url, ownerRole) {
    const client = new pg_1.Client({ connectionString: url, application_name: "ischoolie-migrate" });
    await client.connect();
    try {
        const who = await client.query("SELECT current_user AS role");
        if (who.rows[0]?.role !== ownerRole) {
            throw new Error(`Migrations must run as ${ownerRole}, not ${who.rows[0]?.role ?? "unknown"}.`);
        }
        await client.query("SELECT pg_advisory_lock(hashtext($1))", [LOCK_KEY]);
        try {
            const before = await appliedMigrations(client);
            await (0, migrator_1.migrate)((0, node_postgres_1.drizzle)({ client }), { migrationsFolder: exports.MIGRATIONS_FOLDER, migrationsSchema: "drizzle", migrationsTable: "__drizzle_migrations" });
            const after = await appliedMigrations(client);
            // The job queue's own tables (pg-boss, schema pgboss): installed or upgraded, same lock.
            await (0, queue_1.installJobQueue)(url, ownerRole);
            return after.slice(before.length);
        }
        finally {
            await client.query("SELECT pg_advisory_unlock(hashtext($1))", [LOCK_KEY]);
        }
    }
    finally {
        await client.end();
    }
}
/** Hashes of applied migrations, oldest first (empty before the first run). */
async function appliedMigrations(client) {
    const exists = await client.query("SELECT to_regclass('drizzle.__drizzle_migrations') IS NOT NULL AS ok");
    if (!exists.rows[0]?.ok)
        return [];
    const { rows } = await client.query('SELECT hash FROM drizzle."__drizzle_migrations" ORDER BY created_at');
    return rows.map((r) => r.hash);
}
async function main() {
    const name = "MIGRATION_DATABASE_URL";
    const url = process.env[name];
    const owner = process.env.DATABASE_OWNER_ROLE;
    if (!url || !owner) {
        console.error(`Set ${name} (the owner role) and DATABASE_OWNER_ROLE. Run pnpm setup for local development.`);
        process.exit(1);
    }
    try {
        const applied = await runMigrations(url, owner);
        console.log(applied.length ? `Applied ${applied.length} migration(s).` : "Nothing to apply: the database is up to date.");
    }
    catch (e) {
        // Never print the URL: it contains the owner's password. The database's own error (the
        // "cause") says what went wrong; Drizzle's message only shows the failing SQL.
        const cause = e instanceof Error && e.cause instanceof Error ? e.cause.message : null;
        console.error(`Migration failed: ${cause ?? (e instanceof Error ? e.message : String(e))}`);
        process.exit(1);
    }
}
if (require.main === module)
    void main();
//# sourceMappingURL=migrate.js.map