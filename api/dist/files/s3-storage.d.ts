import { S3Client } from "@aws-sdk/client-s3";
import { type FileStorage, type StoredFile } from "../social/storage";
export interface S3Config {
    bucket: string;
    /** "auto" for R2. */
    region: string;
    /** The account's endpoint, e.g. https://<account>.r2.cloudflarestorage.com. */
    endpoint?: string;
    forcePathStyle?: boolean;
    accessKeyId: string;
    secretAccessKey: string;
    /** Put in front of every key, e.g. "staging/". */
    prefix?: string;
}
export declare function s3Client(cfg: S3Config): S3Client;
export declare class S3FileStorage implements FileStorage {
    private readonly cfg;
    private readonly seedDir;
    private readonly client;
    constructor(cfg: S3Config, seedDir: string, client?: S3Client);
    private k;
    put(key: string, data: Buffer): Promise<void>;
    get(key: string): Promise<StoredFile | null>;
    delete(key: string): Promise<void>;
    /** "a/p" removes "a/p" and "a/p/…" but not "a/p2" (as the database storage does). */
    deletePrefix(prefix: string): Promise<void>;
}
