"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.EncryptedFileStorage = exports.isEncrypted = exports.isPrivateKey = void 0;
exports.parseFileKey = parseFileKey;
exports.encryptFile = encryptFile;
exports.decryptFile = decryptFile;
/**
 * Private documents are encrypted before they're stored (gap S-8): verification evidence,
 * guardian proof and class resources, everything under ws/<workspace>/private/. Whoever gets a
 * copy of the bucket or the database without the key sees only noise.
 *
 * AES-256-GCM, a fresh random 12-byte nonce per file. The file's storage key is the associated
 * data, so an encrypted file can't be moved under another file's name and still open.
 *
 *   "ISCE" | version (1 byte) | nonce (12 bytes) | ciphertext | tag (16 bytes)
 *
 * Files stored before encryption (no "ISCE" header) are read as they are, so files copied from
 * the old site keep working; scripts/copy-files.ts encrypts them on the way to R2. Public media
 * (photos, videos) isn't encrypted: everyone in the network may see it, and videos are read in
 * byte ranges.
 */
const node_crypto_1 = require("node:crypto");
const node_stream_1 = require("node:stream");
const storage_1 = require("../social/storage");
const MAGIC = Buffer.from("ISCE");
const VERSION = 1;
const NONCE = 12;
const TAG = 16;
const HEADER = MAGIC.length + 1 + NONCE;
/** Keys of files that are encrypted: private documents. */
const isPrivateKey = (key) => /^ws\/[A-Za-z0-9_-]+\/private\//.test(key);
exports.isPrivateKey = isPrivateKey;
/** The 32-byte key from FILE_ENCRYPTION_KEY (base64 or base64url). */
function parseFileKey(text) {
    const key = Buffer.from(text.trim(), "base64");
    if (key.length !== 32)
        throw new Error("FILE_ENCRYPTION_KEY must be 32 random bytes, base64-encoded");
    return key;
}
function encryptFile(key, name, plain) {
    const nonce = (0, node_crypto_1.randomBytes)(NONCE);
    const cipher = (0, node_crypto_1.createCipheriv)("aes-256-gcm", key, nonce);
    cipher.setAAD(Buffer.from(name, "utf8"));
    const body = Buffer.concat([cipher.update(plain), cipher.final()]);
    return Buffer.concat([MAGIC, Buffer.from([VERSION]), nonce, body, cipher.getAuthTag()]);
}
const isEncrypted = (data) => data.length >= HEADER + TAG && data.subarray(0, MAGIC.length).equals(MAGIC);
exports.isEncrypted = isEncrypted;
/** The plain file. Throws if it was changed, or stored under another name, or the key is wrong. */
function decryptFile(key, name, data) {
    if (!(0, exports.isEncrypted)(data))
        return data; // stored before encryption
    if (data[MAGIC.length] !== VERSION)
        throw new Error("unknown encrypted file version");
    const nonce = data.subarray(MAGIC.length + 1, HEADER);
    const decipher = (0, node_crypto_1.createDecipheriv)("aes-256-gcm", key, nonce);
    decipher.setAAD(Buffer.from(name, "utf8"));
    decipher.setAuthTag(data.subarray(data.length - TAG));
    return Buffer.concat([decipher.update(data.subarray(HEADER, data.length - TAG)), decipher.final()]);
}
function inMemory(data) {
    return { size: data.length, stream: (range) => node_stream_1.Readable.from([range ? data.subarray(range.start, range.end + 1) : data]) };
}
class EncryptedFileStorage {
    inner;
    key;
    constructor(inner, key) {
        this.inner = inner;
        this.key = key;
    }
    put(key, data) {
        return this.inner.put(key, (0, exports.isPrivateKey)(key) ? encryptFile(this.key, key, data) : data);
    }
    async get(key) {
        const file = await this.inner.get(key);
        if (!file || !(0, exports.isPrivateKey)(key))
            return file;
        // Private documents are at most 4 MB: read whole, check, then serve.
        return inMemory(decryptFile(this.key, key, await (0, storage_1.readAll)(file)));
    }
    delete(key) {
        return this.inner.delete(key);
    }
    deletePrefix(prefix) {
        return this.inner.deletePrefix(prefix);
    }
}
exports.EncryptedFileStorage = EncryptedFileStorage;
//# sourceMappingURL=encrypted-storage.js.map