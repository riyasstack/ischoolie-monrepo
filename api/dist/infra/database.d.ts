/**
 * PostgreSQL connection for the API. The API connects as the restricted app role, never as the
 * role that owns the tables: row-level security (Phase 2) only binds roles that don't own them.
 * assertRestrictedRole() checks this against the live database at startup.
 */
import { Pool } from "pg";
import type { Probe } from "./probes";
export declare function createPool(databaseUrl: string): Pool;
export declare const databaseProbe: (pool: Pool) => Probe;
export declare class UnsafeDatabaseRoleError extends Error {
    readonly problems: string[];
    constructor(problems: string[]);
}
/**
 * Refuses to run as a role that could get around the database's own protections: a superuser,
 * a role with BYPASSRLS (or able to become one), the owner role (or a member of it), or a role
 * that owns the database, a schema or any table. Also requires a statement timeout on the role.
 */
export declare function assertRestrictedRole(pool: Pool, ownerRole: string): Promise<void>;
