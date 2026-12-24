import type { Request } from "express";
import { z } from "zod";
import { accountSchema, profileSchema } from "@ischoolie/shared/schemas";
import { type Ctx } from "../../auth/access";
import { Runner } from "../scope";
declare const timelineQ: z.ZodObject<{
    cursor: z.ZodOptional<z.ZodString>;
    tab: z.ZodDefault<z.ZodEnum<{
        posts: "posts";
        likes: "likes";
        media: "media";
        with_replies: "with_replies";
    }>>;
}, z.core.$strip>;
declare const connectionsQ: z.ZodObject<{
    cursor: z.ZodOptional<z.ZodString>;
    q: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export declare class UserRoutes {
    private readonly r;
    constructor(r: Runner);
    profile(ctx: Ctx, handle: string): Promise<import("@ischoolie/shared/types").ProfileDTO>;
    timeline(ctx: Ctx, handle: string, q: z.output<typeof timelineQ>): Promise<import("@ischoolie/shared/types").TimelinePage>;
    followers(ctx: Ctx, handle: string, q: z.output<typeof connectionsQ>): Promise<{
        items: import("@ischoolie/shared/types").UserListItem[];
        nextCursor: string | null;
    }>;
    following(ctx: Ctx, handle: string, q: z.output<typeof connectionsQ>): Promise<{
        items: import("@ischoolie/shared/types").UserListItem[];
        nextCursor: string | null;
    }>;
    follow(ctx: Ctx, handle: string): Promise<import("@ischoolie/shared/types").ProfileDTO>;
    unfollow(ctx: Ctx, handle: string): Promise<import("@ischoolie/shared/types").ProfileDTO>;
    toggleOn(ctx: Ctx, req: Request, handle: string, toggle: string): Promise<unknown>;
    toggleOff(ctx: Ctx, req: Request, handle: string, toggle: string): Promise<unknown>;
    private toggle;
    followRequests(ctx: Ctx): Promise<{
        incoming: {
            id: string;
            createdAt: string;
            user: import("@ischoolie/shared/types").UserDTO;
            bio: string;
            relationship: import("@ischoolie/shared/types").RelationshipDTO;
            isSelf: boolean;
        }[];
        outgoing: {
            id: string;
            createdAt: string;
            user: import("@ischoolie/shared/types").UserDTO;
            bio: string;
            relationship: import("@ischoolie/shared/types").RelationshipDTO;
            isSelf: boolean;
        }[];
    }>;
    accept(ctx: Ctx, handle: string): Promise<{
        accepted: boolean;
    }>;
    reject(ctx: Ctx, handle: string): Promise<{
        accepted: boolean;
    }>;
    suggestions(ctx: Ctx, q: {
        limit: number;
    }): Promise<import("@ischoolie/shared/types").UserListItem[]>;
    mentions(ctx: Ctx, q: {
        q: string;
    }): Promise<import("@ischoolie/shared/types").UserDTO[]>;
    updateProfile(ctx: Ctx, body: z.output<typeof profileSchema>): Promise<import("@ischoolie/shared/types").ProfileDTO>;
    updateAccount(ctx: Ctx, body: z.output<typeof accountSchema>): Promise<{
        handle: string;
        isProtected: boolean;
        dmPolicy: "EVERYONE" | "FOLLOWING";
    }>;
    blocked(ctx: Ctx): Promise<{
        user: import("@ischoolie/shared/types").UserDTO;
        bio: string;
        relationship: import("@ischoolie/shared/types").RelationshipDTO;
        isSelf: boolean;
    }[]>;
    muted(ctx: Ctx): Promise<{
        user: import("@ischoolie/shared/types").UserDTO;
        bio: string;
        relationship: import("@ischoolie/shared/types").RelationshipDTO;
        isSelf: boolean;
    }[]>;
}
export {};
