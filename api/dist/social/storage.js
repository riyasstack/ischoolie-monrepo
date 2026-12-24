"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.DbFileStorage = exports.STORAGE = void 0;
exports.validKey = validKey;
exports.seedFile = seedFile;
exports.readAll = readAll;
/**
 * Where uploaded files live. Until Phase 5 moves files to R2, the new API uses the same place
 * the live site does: the StoredObject table in PostgreSQL (the old STORAGE_DRIVER=db), so both
 * APIs read each other's uploads. Row-level security limits it to this workspace's keys.
 *
 * Keys starting with "seed/" are the bundled media (avatars, photos, GIFs), read-only, from
 * a folder (SEED_MEDIA_DIR; web/assets/seed while web/ exists).
 *
 * Large files are streamed out 1 MB at a time, each read in its own short transaction.
 */
const node_fs_1 = require("node:fs");
const node_path_1 = __importDefault(require("node:path"));
const node_stream_1 = require("node:stream");
const drizzle_orm_1 = require("drizzle-orm");
const tx_1 = require("../db/tx");
exports.STORAGE = Symbol("STORAGE");
const READ_CHUNK = 1024 * 1024;
function validKey(key) {
    if (!key || key.includes("..") || key.startsWith("/") || node_path_1.default.isAbsolute(key))
        throw new Error("invalid storage key");
}
/** The bundled seed media, read-only. */
async function seedFile(dir, key) {
    const file = node_path_1.default.join(dir, key.slice("seed/".length));
    if (!file.startsWith(node_path_1.default.resolve(dir) + node_path_1.default.sep) && node_path_1.default.resolve(file) !== node_path_1.default.resolve(dir))
        return null;
    try {
        const st = await node_fs_1.promises.stat(file);
        return { size: st.size, stream: (range) => (0, node_fs_1.createReadStream)(file, range ? { start: range.start, end: range.end } : undefined) };
    }
    catch {
        return null;
    }
}
/** Workspace files live under ws/<workspace id>/; the key says whose file it is. */
const WORKSPACE_KEY = /^ws\/([A-Za-z0-9_-]+)\//;
class DbFileStorage {
    db;
    workspaceId;
    seedDir;
    /**
     * workspaceId: the live workspace, for keys outside ws/<id>/.
     */
    constructor(db, workspaceId, seedDir) {
        this.db = db;
        this.workspaceId = workspaceId;
        this.seedDir = seedDir;
    }
    run(key, work) {
        const workspaceId = WORKSPACE_KEY.exec(key)?.[1] ?? this.workspaceId;
        // In the live database row-level security still refuses another workspace's key.
        return (0, tx_1.withActor)(this.db, { workspaceId, userId: null }, work);
    }
    async put(key, data) {
        if (key.startsWith("seed/"))
            throw new Error("seed storage is read-only");
        validKey(key);
        await this.run(key, (tx) => tx.execute((0, drizzle_orm_1.sql) `
        INSERT INTO "StoredObject" ("key", "data", "size") VALUES (${key}, ${data}, ${data.length})
        ON CONFLICT ("key") DO UPDATE SET "data" = EXCLUDED."data", "size" = EXCLUDED."size", "createdAt" = CURRENT_TIMESTAMP`));
    }
    async get(key) {
        if (key.startsWith("seed/"))
            return seedFile(this.seedDir, key);
        validKey(key);
        const rows = (await this.run(key, (tx) => tx.execute((0, drizzle_orm_1.sql) `SELECT "size" FROM "StoredObject" WHERE "key" = ${key}`))).rows;
        const row = rows[0];
        if (!row)
            return null;
        const size = Number(row.size);
        return {
            size,
            stream: (range) => {
                const end = range ? range.end : size - 1;
                let pos = range ? range.start : 0;
                const read = async (from, length) => (await this.run(key, (tx) => tx.execute((0, drizzle_orm_1.sql) `SELECT substring("data" FROM ${from + 1}::int FOR ${length}::int) AS chunk FROM "StoredObject" WHERE "key" = ${key}`)))
                    .rows[0];
                return node_stream_1.Readable.from((async function* () {
                    while (pos <= end) {
                        const length = Math.min(READ_CHUNK, end - pos + 1);
                        const r = await read(pos, length);
                        if (!r)
                            throw new Error("storage object disappeared");
                        yield Buffer.from(r.chunk);
                        pos += length;
                    }
                })());
            },
        };
    }
    async delete(key) {
        if (key.startsWith("seed/"))
            return;
        validKey(key);
        await this.run(key, (tx) => tx.execute((0, drizzle_orm_1.sql) `DELETE FROM "StoredObject" WHERE "key" = ${key}`));
    }
    async deletePrefix(prefix) {
        if (!prefix || prefix.startsWith("seed/"))
            return;
        validKey(prefix);
        // The prefix is a path: "a/p" removes "a/p" and "a/p/…" but not "a/p2".
        await this.run(prefix + "/", (tx) => tx.execute((0, drizzle_orm_1.sql) `DELETE FROM "StoredObject" WHERE "key" = ${prefix} OR starts_with("key", ${prefix + "/"})`));
    }
}
exports.DbFileStorage = DbFileStorage;
/** Reads a whole stored file into memory (parted uploads, at most 40 MB). */
async function readAll(file) {
    const chunks = [];
    for await (const c of file.stream())
        chunks.push(Buffer.from(c));
    return Buffer.concat(chunks);
}
//# sourceMappingURL=storage.js.map