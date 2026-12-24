/**
 * Where files are kept (STORAGE_DRIVER): the StoredObject table (db, as the live site today) or
 * an S3-compatible bucket (s3: Cloudflare R2). Either way private documents are encrypted first.
 */
import type { FilesEnv } from "../config/env";
import type { Db } from "../db/client";
import { type FileStorage } from "../social/storage";
/** workspaceId: the live workspace. */
export declare function createStorage(files: FilesEnv, db: Db, workspaceId: string, seedDir: string): FileStorage;
