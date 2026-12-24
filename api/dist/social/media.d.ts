import type { Readable } from "node:stream";
import type { MediaDTO } from "@ischoolie/shared/types";
import { type FileStorage } from "./storage";
import type { Scope } from "./scope";
export declare const LIMITS: {
    IMAGE: number;
    GIF: number;
    VIDEO: number;
};
export interface UploadOptions {
    scope: string;
    alt?: string;
    width?: number;
    height?: number;
    durationMs?: number;
    poster?: Buffer;
}
export declare function upload(s: Scope, storage: FileStorage, buf: Buffer, opts: UploadOptions): Promise<MediaDTO>;
export declare function setAlt(s: Scope, id: string, alt: string): Promise<MediaDTO>;
export declare function deleteUnattached(s: Scope, storage: FileStorage, id: string): Promise<{
    deleted: boolean;
}>;
/** What a media request answers with: headers and a body stream, or an empty 416. */
export interface MediaResponse {
    status: 200 | 206 | 416;
    headers: Record<string, string>;
    body: Readable | null;
}
export declare function serveMedia(s: Scope, storage: FileStorage, id: string, variant: string | null, rangeHeader: string | null): Promise<MediaResponse>;
/** The bundled GIF collection, labelled as such (no external GIF provider). */
export declare const BUNDLED_GIFS: {
    file: string;
    title: string;
    alt: string;
}[];
/** Copies a bundled GIF into the viewer's uploads so it can be attached like any upload. */
export declare function pickBundledGif(s: Scope, storage: FileStorage, file: string, scope: "POST" | "MESSAGE"): Promise<MediaDTO>;
export declare const UPLOAD_PART_SIZE: number;
export declare function startPartedUpload(s: Scope, size: number): Promise<{
    id: string;
    partSize: number;
    parts: number;
}>;
export declare function putUploadPart(s: Scope, storage: FileStorage, id: string, index: number, body: Buffer, declared: number | null): Promise<{
    part: number;
}>;
export declare function completePartedUpload(s: Scope, storage: FileStorage, id: string, opts: UploadOptions): Promise<MediaDTO>;
