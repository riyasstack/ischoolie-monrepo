import { type S3Client } from "@aws-sdk/client-s3";
import { Client } from "pg";
import { type S3Config } from "./s3-storage";
export interface CopyOptions {
    source: Client;
    s3: S3Config;
    client?: S3Client;
    encryptionKey: Buffer;
    dryRun?: boolean;
    verifyOnly?: boolean;
    limit?: number;
    log?: (line: string) => void;
}
export interface CopyReport {
    objects: number;
    bytes: number;
    copied: number;
    alreadyThere: number;
    verified: number;
    failed: {
        key: string;
        reason: string;
    }[];
}
export declare function copyFiles(o: CopyOptions): Promise<CopyReport>;
