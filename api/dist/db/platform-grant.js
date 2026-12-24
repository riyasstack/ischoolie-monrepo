"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
/**
 * Gives or removes iSchoolie platform staff access (reviewing and verifying institutions) for a
 * live account. There is deliberately no way to do this from the app. Ported from the old site's
 * web/scripts/platform-grant.ts: same arguments, same result, same audit record.
 *
 *   pnpm --filter @ischoolie/api platform:grant <handle> reviewer|admin|none
 *
 * Runs as the owner role (MIGRATION_DATABASE_URL), like migrations, through
 * rls.set_platform_role() (drizzle/0006_platform_grant.sql).
 */
const pg_1 = require("pg");
const ROLES = { reviewer: "REVIEWER", admin: "ADMIN", none: null };
async function main() {
    const handle = process.argv[2]?.replace(/^@/, "");
    const choice = process.argv[3]?.toLowerCase();
    if (!handle || !choice || !(choice in ROLES)) {
        console.error("Usage: pnpm --filter @ischoolie/api platform:grant <handle> reviewer|admin|none");
        process.exit(1);
    }
    const url = process.env.MIGRATION_DATABASE_URL;
    if (!url) {
        console.error("Set MIGRATION_DATABASE_URL (the owner role). Run pnpm setup for local development.");
        process.exit(1);
    }
    const client = new pg_1.Client({ connectionString: url, application_name: "ischoolie-platform-grant" });
    try {
        await client.connect();
        const { rows } = await client.query("SELECT rls.set_platform_role($1, $2) AS handle", [handle, ROLES[choice]]);
        const found = rows[0]?.handle;
        if (!found)
            throw new Error(`No live account @${handle.toLowerCase()}.`);
        console.log(`@${found}: ${choice}`);
    }
    catch (e) {
        // Never print the URL: it contains the owner's password.
        console.error(e instanceof Error ? e.message : String(e));
        process.exitCode = 1;
    }
    finally {
        await client.end().catch(() => undefined);
    }
}
void main();
//# sourceMappingURL=platform-grant.js.map