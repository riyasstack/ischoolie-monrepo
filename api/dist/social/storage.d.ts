import { Readable } from "node:stream";
import type { Db } from "../db/client";
export interface StoredFile {
    size: number;
    /** The bytes (or a byte range, inclusive), as a stream. */
    stream(range?: {
        start: number;
        end: number;
    }): Readable;
}
export interface FileStorage {
    put(key: string, data: Buffer): Promise<void>;
    get(key: string): Promise<StoredFile | null>;
    delete(key: string): Promise<void>;
    deletePrefix(prefix: string): Promise<void>;
}
export declare const STORAGE: unique symbol;
export declare function validKey(key: string): void;
/** The bundled seed media, read-only. */
export declare function seedFile(dir: string, key: string): Promise<StoredFile | null>;
export declare class DbFileStorage implements FileStorage {
    private readonly db;
    private readonly workspaceId;
    private readonly seedDir;
    /**
     * workspaceId: the live workspace, for keys outside ws/<id>/.
     */
    constructor(db: Db, workspaceId: string, seedDir: string);
    private run;
    put(key: string, data: Buffer): Promise<void>;
    get(key: string): Promise<StoredFile | null>;
    delete(key: string): Promise<void>;
    deletePrefix(prefix: string): Promise<void>;
}
/** Reads a whole stored file into memory (parted uploads, at most 40 MB). */
export declare function readAll(file: StoredFile): Promise<Buffer>;
