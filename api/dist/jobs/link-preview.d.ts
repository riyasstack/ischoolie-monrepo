import type { Db } from "../db/client";
import type { FileStorage } from "../social/storage";
export declare class PreviewError extends Error {
}
/** Public unicast only. Exported for tests. */
export declare function isPublicAddress(address: string): boolean;
export interface FetchOptions {
    /** Address policy; tests may widen it to reach a local fixture server. */
    allowAddress?: (address: string) => boolean;
    resolve?: (host: string) => Promise<string[]>;
}
interface Fetched {
    status: number;
    url: URL;
    type: string;
    body: Buffer;
}
export declare function safeFetch(raw: string, accept: string, limit: number, opts?: FetchOptions): Promise<Fetched>;
/** Extracts Open Graph / Twitter card / fallback metadata from HTML. Exported for tests. */
export declare function parseMetadata(html: string, base: URL): {
    title: string | null;
    description: string | null;
    siteName: string;
    image: string | null;
};
export interface PreviewJob {
    workspaceId: string;
    url: string;
    /** The author whose post asked for the card; the card image belongs to them. */
    requestedBy: string;
}
/** Worker handler: fetch, parse, store. Failures are recorded on the card, not retried forever. */
export declare function fetchAndStorePreview(db: Db, storage: FileStorage, job: PreviewJob, opts?: FetchOptions): Promise<"ok" | "failed" | "skipped">;
export {};
