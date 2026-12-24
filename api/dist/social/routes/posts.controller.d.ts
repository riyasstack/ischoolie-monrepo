import type { Request } from "express";
import { z } from "zod";
import { createPostSchema } from "@ischoolie/shared/schemas";
import { type Ctx } from "../../auth/access";
import { Runner } from "../scope";
import { cursorQ } from "./core.controller";
declare const detailQ: z.ZodObject<{
    cursor: z.ZodOptional<z.ZodString>;
    hidden: z.ZodOptional<z.ZodEnum<{
        0: "0";
        1: "1";
    }>>;
}, z.core.$strip>;
export declare class PostRoutes {
    private readonly r;
    constructor(r: Runner);
    create(ctx: Ctx, body: z.output<typeof createPostSchema>): Promise<import("@ischoolie/shared/types").PostDTO[]>;
    get(ctx: Ctx, postId: string): Promise<import("@ischoolie/shared/types").PostDTO | import("@ischoolie/shared/types").UnavailableDTO>;
    detail(ctx: Ctx, postId: string, q: z.output<typeof detailQ>): Promise<import("@ischoolie/shared/types").PostDetailDTO>;
    remove(ctx: Ctx, postId: string): Promise<{
        deleted: boolean;
    }>;
    toggleOn(ctx: Ctx, req: Request, postId: string, toggle: string): Promise<unknown>;
    toggleOff(ctx: Ctx, req: Request, postId: string, toggle: string): Promise<unknown>;
    private toggle;
    vote(ctx: Ctx, postId: string, body: {
        optionId: string;
    }): Promise<import("@ischoolie/shared/types").PostDTO>;
    likes(ctx: Ctx, postId: string, q: z.output<typeof cursorQ>): Promise<{
        items: import("@ischoolie/shared/types").UserListItem[];
        nextCursor: string | null;
    }>;
    reposts(ctx: Ctx, postId: string, q: z.output<typeof cursorQ>): Promise<{
        items: import("@ischoolie/shared/types").UserListItem[];
        nextCursor: string | null;
    }>;
    quotes(ctx: Ctx, postId: string, q: z.output<typeof cursorQ>): Promise<{
        entries: {
            key: string;
            postId: string;
            sortAt: string;
        }[];
        posts: import("@ischoolie/shared/types").PostDTO[];
        nextCursor: string | null;
    }>;
    activity(ctx: Ctx, postId: string): Promise<{
        likes: number;
        reposts: number;
        quotes: number;
        replies: number;
        bookmarks: number;
        detailOpens: number;
        last7Days: {
            day: string;
            engagements: number;
        }[];
        recordedSince: string;
    }>;
    clearBookmarks(ctx: Ctx): Promise<{
        removed: number;
    }>;
}
export {};
