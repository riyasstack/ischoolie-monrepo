import { z } from "zod";
import { messageSchema } from "@ischoolie/shared/schemas";
import { type Ctx } from "../../auth/access";
import { Runner } from "../scope";
declare const searchQ: z.ZodObject<{
    cursor: z.ZodOptional<z.ZodString>;
    q: z.ZodDefault<z.ZodString>;
    f: z.ZodDefault<z.ZodEnum<{
        user: "user";
        live: "live";
        top: "top";
        image: "image";
        video: "video";
    }>>;
}, z.core.$strip>;
declare const handleList: z.ZodObject<{
    handles: z.ZodArray<z.ZodString>;
    name: z.ZodOptional<z.ZodNullable<z.ZodString>>;
}, z.core.$strip>;
declare const conversationPatch: z.ZodObject<{
    name: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    muted: z.ZodOptional<z.ZodBoolean>;
    draft: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
declare const messagesQ: z.ZodObject<{
    before: z.ZodOptional<z.ZodString>;
    after: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export declare class SearchRoutes {
    private readonly r;
    constructor(r: Runner);
    search(ctx: Ctx, q: z.output<typeof searchQ>): Promise<import("@ischoolie/shared/types").TimelinePage | {
        items: import("@ischoolie/shared/types").UserListItem[];
        nextCursor: string | null;
    }>;
    typeahead(ctx: Ctx, q: {
        q: string;
    }): Promise<{
        users: import("@ischoolie/shared/types").UserDTO[];
        hashtags: {
            tag: string;
            count: number;
        }[];
        topics: {
            slug: string;
            name: string;
        }[];
        institutions: {
            slug: string;
            name: string;
            city: string;
        }[];
    }>;
    history(ctx: Ctx): Promise<{
        recent: {
            id: string;
            query: string;
        }[];
        saved: {
            id: string;
            query: string;
        }[];
    }>;
    clearHistory(ctx: Ctx): Promise<{
        recent: {
            id: string;
            query: string;
        }[];
        saved: {
            id: string;
            query: string;
        }[];
    }>;
    clearOne(ctx: Ctx, searchId: string): Promise<{
        recent: {
            id: string;
            query: string;
        }[];
        saved: {
            id: string;
            query: string;
        }[];
    }>;
    save(ctx: Ctx, body: {
        query: string;
    }): Promise<{
        recent: {
            id: string;
            query: string;
        }[];
        saved: {
            id: string;
            query: string;
        }[];
    }>;
    unsave(ctx: Ctx, body: {
        query: string;
    }): Promise<{
        recent: {
            id: string;
            query: string;
        }[];
        saved: {
            id: string;
            query: string;
        }[];
    }>;
    trends(ctx: Ctx, q: {
        category?: string;
    }): Promise<import("@ischoolie/shared/types").TrendDTO[]>;
}
export declare class MessageRoutes {
    private readonly r;
    constructor(r: Runner);
    list(ctx: Ctx, q: {
        box: "inbox" | "requests";
    }): Promise<import("@ischoolie/shared/types").ConversationDTO[]>;
    start(ctx: Ctx, body: z.output<typeof handleList>): Promise<import("@ischoolie/shared/types").ConversationDTO>;
    get(ctx: Ctx, cid: string): Promise<import("@ischoolie/shared/types").ConversationDTO>;
    update(ctx: Ctx, cid: string, body: z.output<typeof conversationPatch>): Promise<import("@ischoolie/shared/types").ConversationDTO>;
    leave(ctx: Ctx, cid: string): Promise<{
        ok: boolean;
    }>;
    messages(ctx: Ctx, cid: string, q: z.output<typeof messagesQ>): Promise<{
        items: import("@ischoolie/shared/types").MessageDTO[];
        hasMore: boolean;
    }>;
    send(ctx: Ctx, cid: string, body: z.output<typeof messageSchema>): Promise<import("@ischoolie/shared/types").MessageDTO>;
    read(ctx: Ctx, cid: string): Promise<{
        ok: boolean;
    }>;
    typing(ctx: Ctx, cid: string): Promise<{
        ok: boolean;
    }>;
    respond(ctx: Ctx, cid: string, body: {
        action: "accept" | "delete";
    }): Promise<{
        ok: boolean;
    }>;
    addMembers(ctx: Ctx, cid: string, body: z.output<typeof handleList>): Promise<import("@ischoolie/shared/types").ConversationDTO>;
    removeMember(ctx: Ctx, cid: string, handle: string): Promise<import("@ischoolie/shared/types").ConversationDTO>;
    media(ctx: Ctx, cid: string): Promise<import("@ischoolie/shared/types").MediaDTO[]>;
    hide(ctx: Ctx, mid: string): Promise<{
        ok: boolean;
    }>;
    react(ctx: Ctx, mid: string, body: {
        emoji: string | null;
    }): Promise<import("@ischoolie/shared/types").MessageDTO>;
    recipients(ctx: Ctx, q: {
        q: string;
    }): Promise<{
        user: import("@ischoolie/shared/types").UserDTO;
        canMessage: boolean;
        reason: string | null;
    }[]>;
}
export {};
