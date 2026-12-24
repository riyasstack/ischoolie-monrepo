import type { FileStorage, StoredFile } from "../social/storage";
import type { Scope } from "../social/scope";
/** The old limit (Vercel's request size), kept so both APIs accept the same files. */
export declare const PRIVATE_FILE_MAX: number;
export interface UploadedDoc {
    name: string;
    data: Buffer;
}
type Owner = {
    applicationId: string;
} | {
    guardianLinkId: string;
} | {
    resourceId: string;
};
/** Callers check that the actor may attach a file to `owner` first. */
export declare function savePrivateFile(s: Scope, storage: FileStorage, file: UploadedDoc, owner: Owner, kind?: string): Promise<{
    id: string;
    name: string;
    createdAt: Date;
    workspaceId: string;
    kind: string;
    mime: string;
    storageKey: string;
    bytes: number;
    applicationId: string | null;
    uploadedById: string;
    guardianLinkId: string | null;
    resourceId: string | null;
}>;
export declare function deletePrivateFile(s: Scope, storage: FileStorage, f: {
    id: string;
    storageKey: string;
}): Promise<void>;
export declare function servePrivateFile(s: Scope, storage: FileStorage, id: string): Promise<{
    headers: Record<string, string>;
    file: StoredFile;
}>;
export {};
