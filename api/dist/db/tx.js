"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.withActor = withActor;
/**
 * Runs database work as one person, in one transaction.
 *
 * Row-level security (drizzle/0001_row_level_security.sql) decides what each query may see and
 * change from settings made here with SET LOCAL (set_config(..., true)). They end with the
 * transaction, so a pooled connection never carries one request's identity into the next, and
 * a query made outside withActor() sees nothing.
 *
 * Every value is sent as a query parameter, never spliced into SQL.
 */
const drizzle_orm_1 = require("drizzle-orm");
const after_commit_1 = require("./after-commit");
const LOOKUP_SETTINGS = {
    authSubject: "app.auth_subject",
    sessionTokenHash: "app.session_token_hash",
    sessionCodeHash: "app.session_code_hash",
    guardianCodeHash: "app.guardian_code_hash",
    consentCodeHash: "app.consent_code_hash",
};
async function withActor(db, actor, work, lookups = {}) {
    if (!actor.workspaceId)
        throw new Error("withActor needs a workspace.");
    const settings = [
        ["app.workspace_id", actor.workspaceId],
        ["app.user_id", actor.userId ?? ""],
        ...Object.keys(LOOKUP_SETTINGS).map((k) => [LOOKUP_SETTINGS[k], lookups[k] ?? ""]),
    ];
    // Live events and other after-commit work queued inside run only once the transaction has committed.
    return (0, after_commit_1.collectAfterCommit)(() => db.transaction(async (tx) => {
        await tx.execute((0, drizzle_orm_1.sql) `SELECT ${drizzle_orm_1.sql.join(settings.map(([name, value]) => (0, drizzle_orm_1.sql) `set_config(${name}, ${value}, true)`), (0, drizzle_orm_1.sql) `, `)}`);
        return work(tx);
    }));
}
//# sourceMappingURL=tx.js.map