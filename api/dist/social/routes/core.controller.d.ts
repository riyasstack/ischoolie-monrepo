import { z } from "zod";
import { mutedWordSchema, preferencesSchema, reportSchema } from "@ischoolie/shared/schemas";
import { type Ctx } from "../../auth/access";
import { ZodPipe } from "../../common/zod.pipe";
import { Runner } from "../scope";
export declare const cursorQ: z.ZodObject<{
    cursor: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export declare const id: ZodPipe<z.ZodString>;
export declare class CoreRoutes {
    private readonly r;
    constructor(r: Runner);
    session(ctx: Ctx): Promise<import("@ischoolie/shared/types").SessionDTO & import("@ischoolie/shared/education").SessionSetup>;
    badges(ctx: Ctx): Promise<{
        notifications: number;
        messages: number;
        followRequests: number;
    }>;
    /** The one automatic feed (new: the old site had only Home and Latest). */
    feed(ctx: Ctx, q: z.output<typeof cursorQ>): Promise<import("@ischoolie/shared/types").TimelinePage>;
    home(ctx: Ctx, q: z.output<typeof cursorQ>): Promise<import("@ischoolie/shared/types").TimelinePage>;
    latest(ctx: Ctx, q: z.output<typeof cursorQ>): Promise<import("@ischoolie/shared/types").TimelinePage>;
    newPosts(ctx: Ctx, q: {
        since: string;
    }): Promise<{
        count: number;
        authors: import("@ischoolie/shared/types").UserDTO[];
    }>;
    bookmarks(ctx: Ctx, q: z.output<typeof cursorQ>): Promise<import("@ischoolie/shared/types").TimelinePage & {
        unavailable: number;
    }>;
    preferences(ctx: Ctx): Promise<import("@ischoolie/shared/types").PreferencesDTO>;
    updatePreferences(ctx: Ctx, body: z.output<typeof preferencesSchema>): Promise<import("@ischoolie/shared/types").PreferencesDTO>;
    mutedWords(ctx: Ctx): Promise<{
        id: string;
        phrase: string;
        inHome: boolean;
        inNotifications: boolean;
        expiresAt: string | null;
        expired: boolean;
    }[]>;
    addMutedWord(ctx: Ctx, body: z.output<typeof mutedWordSchema>): Promise<{
        id: string;
        phrase: string;
        inHome: boolean;
        inNotifications: boolean;
        expiresAt: string | null;
        expired: boolean;
    }[]>;
    removeMutedWord(ctx: Ctx, wordId: string): Promise<{
        id: string;
        phrase: string;
        inHome: boolean;
        inNotifications: boolean;
        expiresAt: string | null;
        expired: boolean;
    }[]>;
    reports(ctx: Ctx): Promise<{
        id: string;
        targetType: "POST" | "MESSAGE" | "LIST" | "USER";
        category: string;
        status: string;
        createdAt: string;
    }[]>;
    report(ctx: Ctx, body: z.output<typeof reportSchema>): Promise<{
        id: string;
        status: "received";
        createdAt: string;
    }>;
    notifications(ctx: Ctx, q: {
        cursor?: string;
        tab: "all" | "mentions";
    }): Promise<{
        items: import("@ischoolie/shared/types").NotificationGroupDTO[];
        nextCursor: string | null;
    }>;
    read(ctx: Ctx, body: {
        upTo?: string;
    }): Promise<{
        notifications: number;
        messages: number;
        followRequests: number;
    }>;
}
