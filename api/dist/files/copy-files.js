"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.copyFiles = copyFiles;
/**
 * Copies every file out of the StoredObject table into the bucket (R2), then checks each copy.
 * Phase 5 rehearses it; Phase 11 runs it for real against the old site's database. It never
 * changes or deletes anything in the database: the table stays until Phase 12.
 *
 *   pnpm --filter @ischoolie/api files:copy -- --dry-run      what would be copied (counts, sizes)
 *   pnpm --filter @ischoolie/api files:copy                   copy, then check every copy
 *   pnpm --filter @ischoolie/api files:copy -- --verify-only  check copies already made
 *   pnpm --filter @ischoolie/api files:copy -- --limit 100    only the first 100 (a rehearsal)
 *
 * Settings: COPY_SOURCE_DATABASE_URL (a role that can read every StoredObject row: the old site's
 * database URL, or the superuser on a database built by our migrations, where row-level security
 * hides the rows from everyone else), the bucket's S3_* settings and FILE_ENCRYPTION_KEY.
 *
 * Each file is checked by its SHA-256: the copy is downloaded again (and decrypted, for private
 * documents) and must match the original byte for byte. The hash is also stored with the copy
 * (x-amz-meta-sha256), so a second run skips files already copied and can be stopped and
 * restarted at any time. Exits with an error if any file failed.
 */
const node_crypto_1 = require("node:crypto");
const client_s3_1 = require("@aws-sdk/client-s3");
const pg_1 = require("pg");
const encrypted_storage_1 = require("./encrypted-storage");
const s3_storage_1 = require("./s3-storage");
const sha256 = (data) => (0, node_crypto_1.createHash)("sha256").update(data).digest("hex");
async function body(obj) {
    const chunks = [];
    for await (const c of obj.Body)
        chunks.push(Buffer.from(c));
    return Buffer.concat(chunks);
}
async function copyFiles(o) {
    const client = o.client ?? (0, s3_storage_1.s3Client)(o.s3);
    const log = o.log ?? (() => undefined);
    const dest = (key) => `${o.s3.prefix ?? ""}${key}`;
    const report = { objects: 0, bytes: 0, copied: 0, alreadyThere: 0, verified: 0, failed: [] };
    // Reads only: the source can't be changed by this script, even by mistake.
    await o.source.query("SET SESSION CHARACTERISTICS AS TRANSACTION READ ONLY");
    let after = "";
    for (;;) {
        const remaining = o.limit === undefined ? 200 : Math.min(200, o.limit - report.objects);
        if (remaining <= 0)
            break;
        const { rows } = await o.source.query('SELECT "key", "size" FROM "StoredObject" WHERE "key" > $1 ORDER BY "key" LIMIT $2', [after, remaining]);
        if (!rows.length)
            break;
        for (const { key, size } of rows) {
            after = key;
            report.objects++;
            report.bytes += Number(size);
            if (o.dryRun)
                continue;
            try {
                const [row] = (await o.source.query('SELECT "data" FROM "StoredObject" WHERE "key" = $1', [key])).rows;
                if (!row)
                    throw new Error("disappeared from the source");
                const plain = row.data;
                const hash = sha256(plain);
                let there = false;
                try {
                    const head = await client.send(new client_s3_1.HeadObjectCommand({ Bucket: o.s3.bucket, Key: dest(key) }));
                    there = head.Metadata?.sha256 === hash;
                }
                catch (e) {
                    if (e.$metadata?.httpStatusCode !== 404)
                        throw e;
                }
                if (o.verifyOnly && !there)
                    throw new Error("not copied yet, or copied from different contents");
                if (there)
                    report.alreadyThere++;
                else {
                    const stored = (0, encrypted_storage_1.isPrivateKey)(key) ? (0, encrypted_storage_1.encryptFile)(o.encryptionKey, key, plain) : plain;
                    await client.send(new client_s3_1.PutObjectCommand({ Bucket: o.s3.bucket, Key: dest(key), Body: stored, ContentLength: stored.length, Metadata: { sha256: hash } }));
                    report.copied++;
                }
                // Read the copy back and compare it with the original.
                const copy = await body(await client.send(new client_s3_1.GetObjectCommand({ Bucket: o.s3.bucket, Key: dest(key) })));
                const opened = (0, encrypted_storage_1.isPrivateKey)(key) ? (0, encrypted_storage_1.decryptFile)(o.encryptionKey, key, copy) : copy;
                if (sha256(opened) !== hash)
                    throw new Error("the copy doesn't match the original");
                report.verified++;
            }
            catch (e) {
                report.failed.push({ key, reason: e instanceof Error ? e.message : String(e) });
            }
            if (report.objects % 100 === 0)
                log(`${report.objects} files checked (${report.failed.length} failed)`);
        }
    }
    return report;
}
async function main() {
    const args = process.argv.slice(2);
    const flag = (name) => args.includes(name);
    const limitAt = args.indexOf("--limit");
    const limit = limitAt >= 0 ? Number(args[limitAt + 1]) : undefined;
    const env = process.env;
    const missing = ["COPY_SOURCE_DATABASE_URL", "S3_BUCKET", "S3_REGION", "S3_ACCESS_KEY_ID", "S3_SECRET_ACCESS_KEY", "FILE_ENCRYPTION_KEY"].filter((n) => !env[n]);
    if (missing.length || (limit !== undefined && !(limit > 0))) {
        console.error(missing.length ? `Set ${missing.join(", ")}. See api/README.md, "Files".` : "--limit needs a positive number.");
        process.exit(1);
    }
    const source = new pg_1.Client({ connectionString: env.COPY_SOURCE_DATABASE_URL, application_name: "ischoolie-copy-files" });
    try {
        await source.connect();
        const report = await copyFiles({
            source,
            s3: {
                bucket: env.S3_BUCKET,
                region: env.S3_REGION,
                endpoint: env.S3_ENDPOINT || undefined,
                forcePathStyle: env.S3_FORCE_PATH_STYLE === "true",
                accessKeyId: env.S3_ACCESS_KEY_ID,
                secretAccessKey: env.S3_SECRET_ACCESS_KEY,
                prefix: env.S3_PREFIX ?? "",
            },
            encryptionKey: (0, encrypted_storage_1.parseFileKey)(env.FILE_ENCRYPTION_KEY),
            dryRun: flag("--dry-run"),
            verifyOnly: flag("--verify-only"),
            limit,
            log: (line) => console.log(line),
        });
        // Keys only, never file contents or settings.
        console.log(JSON.stringify(report, null, 2));
        if (report.failed.length)
            process.exitCode = 1;
    }
    catch (e) {
        // Never print the URL: it contains a password.
        console.error(`Copy failed: ${e instanceof Error ? e.message : String(e)}`);
        process.exitCode = 1;
    }
    finally {
        await source.end().catch(() => undefined);
    }
}
if (require.main === module)
    void main();
//# sourceMappingURL=copy-files.js.map