import type { Request, Response } from "express";
import { z } from "zod";
import { altSchema } from "@ischoolie/shared/schemas";
import { type Ctx } from "../../auth/access";
import { Runner } from "../scope";
import { type FileStorage } from "../storage";
type Files = {
    file?: Express.Multer.File[];
    poster?: Express.Multer.File[];
};
export declare class MediaRoutes {
    private readonly r;
    private readonly storage;
    constructor(r: Runner, storage: FileStorage);
    upload(ctx: Ctx, files?: Files, body?: Record<string, string>): Promise<import("@ischoolie/shared/types").MediaDTO>;
    startUpload(ctx: Ctx, body: {
        size: number;
    }): Promise<{
        id: string;
        partSize: number;
        parts: number;
    }>;
    putPart(ctx: Ctx, uploadId: string, n: string, req: Request, length?: string): Promise<{
        part: number;
    }>;
    complete(ctx: Ctx, uploadId: string, files?: Files, body?: Record<string, string>): Promise<import("@ischoolie/shared/types").MediaDTO>;
    serve(ctx: Ctx, mediaId: string, v: string | undefined, range: string | undefined, res: Response): Promise<void>;
    alt(ctx: Ctx, mediaId: string, body: z.output<typeof altSchema>): Promise<import("@ischoolie/shared/types").MediaDTO>;
    remove(ctx: Ctx, mediaId: string): Promise<{
        deleted: boolean;
    }>;
    gifs(): {
        previewUrl: string;
        file: string;
        title: string;
        alt: string;
    }[];
    gif(file: string, res: Response): Promise<void>;
    pickGif(ctx: Ctx, body: {
        file: string;
        scope: "POST" | "MESSAGE";
    }): Promise<import("@ischoolie/shared/types").MediaDTO>;
}
export {};
