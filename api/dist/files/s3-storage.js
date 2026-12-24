"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.S3FileStorage = void 0;
exports.s3Client = s3Client;
/**
 * Files in an S3-compatible bucket: Cloudflare R2 in production (Phase 9), any S3-compatible
 * server elsewhere. Ported from web/src/server/storage/s3.ts.
 *
 * The bucket is private: nothing in it is public, and every file still goes out through the API
 * (/v1/media/…, private documents), which checks who may see it. Keys are the same as in the
 * StoredObject table, so files copied out of it (scripts/copy-files.ts) are found unchanged.
 * Keys starting with "seed/" are the bundled media, read from a folder as before.
 */
const node_stream_1 = require("node:stream");
const client_s3_1 = require("@aws-sdk/client-s3");
const storage_1 = require("../social/storage");
function s3Client(cfg) {
    return new client_s3_1.S3Client({
        region: cfg.region,
        endpoint: cfg.endpoint,
        forcePathStyle: cfg.forcePathStyle,
        credentials: { accessKeyId: cfg.accessKeyId, secretAccessKey: cfg.secretAccessKey },
        // Widest compatibility with S3-compatible services (R2 doesn't take every checksum header).
        requestChecksumCalculation: "WHEN_REQUIRED",
        responseChecksumValidation: "WHEN_REQUIRED",
    });
}
const isMissing = (e) => {
    const err = e;
    return err?.name === "NotFound" || err?.name === "NoSuchKey" || err?.$metadata?.httpStatusCode === 404;
};
class S3FileStorage {
    cfg;
    seedDir;
    client;
    constructor(cfg, seedDir, client) {
        this.cfg = cfg;
        this.seedDir = seedDir;
        this.client = client ?? s3Client(cfg);
    }
    k(key) {
        return `${this.cfg.prefix ?? ""}${key}`;
    }
    async put(key, data) {
        if (key.startsWith("seed/"))
            throw new Error("seed storage is read-only");
        (0, storage_1.validKey)(key);
        await this.client.send(new client_s3_1.PutObjectCommand({ Bucket: this.cfg.bucket, Key: this.k(key), Body: data, ContentLength: data.length }));
    }
    async get(key) {
        if (key.startsWith("seed/"))
            return (0, storage_1.seedFile)(this.seedDir, key);
        (0, storage_1.validKey)(key);
        let size;
        try {
            const head = await this.client.send(new client_s3_1.HeadObjectCommand({ Bucket: this.cfg.bucket, Key: this.k(key) }));
            size = Number(head.ContentLength ?? 0);
        }
        catch (e) {
            if (isMissing(e))
                return null;
            throw e;
        }
        const { client, cfg } = this;
        const k = this.k(key);
        return {
            size,
            stream: (range) => node_stream_1.Readable.from((async function* () {
                const obj = await client.send(new client_s3_1.GetObjectCommand({ Bucket: cfg.bucket, Key: k, Range: range ? `bytes=${range.start}-${range.end}` : undefined }));
                if (!obj.Body)
                    return;
                for await (const chunk of obj.Body)
                    yield Buffer.from(chunk);
            })()),
        };
    }
    async delete(key) {
        if (key.startsWith("seed/"))
            return;
        (0, storage_1.validKey)(key);
        await this.client.send(new client_s3_1.DeleteObjectCommand({ Bucket: this.cfg.bucket, Key: this.k(key) }));
    }
    /** "a/p" removes "a/p" and "a/p/…" but not "a/p2" (as the database storage does). */
    async deletePrefix(prefix) {
        if (!prefix || prefix.startsWith("seed/"))
            return;
        (0, storage_1.validKey)(prefix);
        await this.delete(prefix).catch((e) => {
            if (!isMissing(e))
                throw e;
        });
        let token;
        do {
            const page = await this.client.send(new client_s3_1.ListObjectsV2Command({ Bucket: this.cfg.bucket, Prefix: this.k(`${prefix}/`), ContinuationToken: token }));
            const keys = (page.Contents ?? []).map((o) => o.Key).filter(Boolean);
            for (let i = 0; i < keys.length; i += 1000) {
                await this.client.send(new client_s3_1.DeleteObjectsCommand({ Bucket: this.cfg.bucket, Delete: { Objects: keys.slice(i, i + 1000).map((Key) => ({ Key })), Quiet: true } }));
            }
            token = page.IsTruncated ? page.NextContinuationToken : undefined;
        } while (token);
    }
}
exports.S3FileStorage = S3FileStorage;
//# sourceMappingURL=s3-storage.js.map