"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
/**
 * Starts the API. In order: check the settings, connect to PostgreSQL and make sure the role is
 * the restricted app role, connect to Valkey, find the live workspace, then listen. Any failure
 * stops the process with a message that names the problem (never a secret) so Docker restarts it
 * or the deploy fails.
 */
const worker_1 = require("./jobs/worker");
const common_1 = require("@nestjs/common");
const app_1 = require("./app");
const env_1 = require("./config/env");
const rate_limit_1 = require("./auth/rate-limit");
const database_1 = require("./infra/database");
const valkey_1 = require("./infra/valkey");
const client_1 = require("./db/client");
const store_1 = require("./auth/store");
const workos_1 = require("./auth/workos");
const files_1 = require("./files");
const server_1 = require("./realtime/server");
const authenticate_1 = require("./realtime/authenticate");
const transport_1 = require("./push/transport");
/**
 * Live updates (Socket.IO on /v1/realtime), unless REALTIME=off: then the apps keep polling, as
 * before Phase 6. Attached before listening, so the first connection already finds it.
 */
async function startRealtime(app, env, valkey, workspaceId) {
    if (process.env.REALTIME === "off")
        return undefined;
    const limiter = app.get(rate_limit_1.RateLimiter);
    return (0, server_1.attachRealtime)(app.getHttpServer(), {
        corsOrigins: env.corsOrigins,
        trustCloudflare: env.auth.trustCloudflare,
        clientIpHeader: env.auth.clientIpHeader,
        authenticate: (0, authenticate_1.authenticatorFor)(app, workspaceId),
        limit: (key, limit, windowSeconds) => limiter.hit(key, limit, windowSeconds),
        valkey,
    });
}
async function main() {
    const log = new common_1.Logger("startup");
    let env;
    try {
        env = (0, env_1.loadEnv)();
    }
    catch (e) {
        if (e instanceof env_1.EnvError) {
            log.error(e.message);
            process.exit(1);
        }
        throw e;
    }
    const pool = (0, database_1.createPool)(env.databaseUrl);
    const valkey = (0, valkey_1.createValkey)(env.valkeyUrl);
    let stopWorker;
    let realtime;
    const beforeShutdown = [];
    const closeAll = async () => {
        await stopWorker?.();
        await realtime?.close();
        await Promise.allSettled([pool.end(), valkey.quit()]);
    };
    let workspaceId = null;
    try {
        await (0, database_1.assertRestrictedRole)(pool, env.databaseOwnerRole);
        await valkey.connect();
        workspaceId = (await pool.query("SELECT rls.live_workspace_id() AS id")).rows[0]?.id ?? null;
    }
    catch (e) {
        log.error(e instanceof database_1.UnsafeDatabaseRoleError ? e.message : `Can't reach a dependency: ${e instanceof Error ? e.message : String(e)}`);
        await closeAll();
        process.exit(1);
    }
    if (!workspaceId) {
        log.error('The database has no live workspace. Run "pnpm --filter @ischoolie/api db:bootstrap" once.');
        await closeAll();
        process.exit(1);
    }
    const db = (0, client_1.createDb)(pool);
    const storage = (0, files_1.createStorage)(env.files, db, workspaceId, env.seedMediaDir);
    const app = await (0, app_1.createApp)(env, {
        probes: [(0, database_1.databaseProbe)(pool), (0, valkey_1.valkeyProbe)(valkey)],
        shutdown: [closeAll],
        beforeShutdown,
        accounts: {
            auth: env.auth,
            db,
            workspaceId,
            storage,
            push: env.push,
            store: new store_1.ValkeyStore(valkey),
            workos: new workos_1.WorkosClient({ clientId: env.auth.workosClientId, apiKey: env.auth.workosApiKey, redirectUri: env.auth.workosRedirectUri }),
        },
    });
    realtime = await startRealtime(app, env, valkey, workspaceId);
    if (realtime)
        beforeShutdown.push(realtime.close);
    await app.listen(env.port, env.host);
    if (process.env.RUN_BACKGROUND_JOBS === "true")
        stopWorker = (0, worker_1.startWorker)(db, storage, { db, transport: new transport_1.HttpPushTransport(env.push), now: Date.now });
    log.log(`Listening on http://${env.host}:${env.port}/v1 (${env.nodeEnv})`);
}
void main();
//# sourceMappingURL=main.js.map