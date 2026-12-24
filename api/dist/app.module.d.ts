import { type DynamicModule } from "@nestjs/common";
import { type Probe } from "./infra/probes";
import { type FileStorage } from "./social/storage";
import { type PushConfig } from "./push/transport";
import { type KeyValueStore } from "./auth/store";
import { type WorkosPort } from "./auth/workos";
import type { AuthConfig } from "./config/env";
import type { Db } from "./db/client";
export declare const SHUTDOWN: unique symbol;
export declare const BEFORE_SHUTDOWN: unique symbol;
export interface AppDeps {
    probes: Probe[];
    /** Run on shutdown, e.g. closing the database pool. */
    shutdown?: Array<() => Promise<unknown>>;
    /** Run before the HTTP server stops, e.g. ending live-updates connections it would wait for. May be added to after startup. */
    beforeShutdown?: Array<() => Promise<unknown>>;
    /** Sign-in and accounts. Left out by tests that only check the HTTP layer. */
    accounts?: AccountsDeps;
}
export interface AccountsDeps {
    auth: AuthConfig;
    db: Db;
    workspaceId: string;
    store: KeyValueStore;
    workos: WorkosPort;
    /** Defaults to Date.now. */
    clock?: () => number;
    /** Where uploaded files are kept (until Phase 5: the StoredObject table). */
    storage: FileStorage;
    /** Push alerts (docs/NOTIFICATIONS.md). Left out: no browser push key, phones still register. */
    push?: PushConfig;
}
/**
 * The root module. Dependencies come in from outside (main.ts in production, fakes in tests), so
 * nothing here opens a connection by itself. Every provider is injected by an explicit token.
 */
export declare class AppModule {
    static register(deps: AppDeps): DynamicModule;
}
