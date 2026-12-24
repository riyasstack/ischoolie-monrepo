"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createStorage = createStorage;
const storage_1 = require("../social/storage");
const encrypted_storage_1 = require("./encrypted-storage");
const s3_storage_1 = require("./s3-storage");
/** workspaceId: the live workspace. */
function createStorage(files, db, workspaceId, seedDir) {
    const inner = files.driver === "s3" ? new s3_storage_1.S3FileStorage(files.s3, seedDir) : new storage_1.DbFileStorage(db, workspaceId, seedDir);
    return new encrypted_storage_1.EncryptedFileStorage(inner, files.encryptionKey);
}
//# sourceMappingURL=index.js.map