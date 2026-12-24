import type { Request } from "express";
import { z } from "zod";
import { draftSchema, listSchema, momentSchema, scheduleSchema } from "@ischoolie/shared/schemas";
import { type Ctx } from "../../auth/access";
import { Runner } from "../scope";
import { cursorQ } from "./core.controller";
export declare class CollectionRoutes {
    private readonly r;
    constructor(r: Runner);
    lists(ctx: Ctx): Promise<{
        pinned: import("@ischoolie/shared/types").ListDTO[];
        yours: import("@ischoolie/shared/types").ListDTO[];
        discover: import("@ischoolie/shared/types").ListDTO[];
    }>;
    createList(ctx: Ctx, body: z.output<typeof listSchema>): Promise<import("@ischoolie/shared/types").ListDTO>;
    getList(ctx: Ctx, listId: string): Promise<import("@ischoolie/shared/types").ListDTO>;
    updateList(ctx: Ctx, listId: string, body: z.output<typeof listSchema>): Promise<import("@ischoolie/shared/types").ListDTO>;
    deleteList(ctx: Ctx, listId: string): Promise<{
        deleted: boolean;
    }>;
    listTimeline(ctx: Ctx, listId: string, q: z.output<typeof cursorQ>): Promise<import("@ischoolie/shared/types").TimelinePage>;
    members(ctx: Ctx, listId: string): Promise<import("@ischoolie/shared/types").UserListItem[]>;
    followers(ctx: Ctx, listId: string): Promise<import("@ischoolie/shared/types").UserListItem[]>;
    addMember(ctx: Ctx, req: Request, listId: string, handle: string): Promise<import("@ischoolie/shared/types").ListDTO>;
    removeMember(ctx: Ctx, req: Request, listId: string, handle: string): Promise<import("@ischoolie/shared/types").ListDTO>;
    listToggleOn(ctx: Ctx, req: Request, listId: string, toggle: string): Promise<unknown>;
    listToggleOff(ctx: Ctx, req: Request, listId: string, toggle: string): Promise<unknown>;
    private listToggle;
    ownedBy(ctx: Ctx, handle: string): Promise<import("@ischoolie/shared/types").ListDTO[]>;
    containing(ctx: Ctx, handle: string): Promise<import("@ischoolie/shared/types").ListDTO[]>;
    membership(ctx: Ctx, handle: string): Promise<{
        list: import("@ischoolie/shared/types").ListDTO;
        isMember: boolean;
    }[]>;
    topics(ctx: Ctx): Promise<{
        followed: import("@ischoolie/shared/types").TopicDTO[];
        suggested: import("@ischoolie/shared/types").TopicDTO[];
    }>;
    topic(ctx: Ctx, slug: string): Promise<import("@ischoolie/shared/types").TopicDTO>;
    topicTimeline(ctx: Ctx, slug: string, q: z.output<typeof cursorQ>): Promise<import("@ischoolie/shared/types").TimelinePage>;
    followTopic(ctx: Ctx, slug: string): Promise<import("@ischoolie/shared/types").TopicDTO>;
    unfollowTopic(ctx: Ctx, slug: string): Promise<import("@ischoolie/shared/types").TopicDTO>;
    moments(ctx: Ctx): Promise<{
        mine: import("@ischoolie/shared/types").MomentDTO[];
        discover: import("@ischoolie/shared/types").MomentDTO[];
    }>;
    createMoment(ctx: Ctx, body: z.output<typeof momentSchema>): Promise<{
        moment: import("@ischoolie/shared/types").MomentDTO;
        items: ({
            post: import("@ischoolie/shared/types").PostDTO;
            unavailable?: undefined;
        } | {
            unavailable: import("@ischoolie/shared/types").UnavailableDTO;
            post?: undefined;
        })[];
        posts: import("@ischoolie/shared/types").PostDTO[];
    }>;
    moment(ctx: Ctx, mid: string): Promise<{
        moment: import("@ischoolie/shared/types").MomentDTO;
        items: ({
            post: import("@ischoolie/shared/types").PostDTO;
            unavailable?: undefined;
        } | {
            unavailable: import("@ischoolie/shared/types").UnavailableDTO;
            post?: undefined;
        })[];
        posts: import("@ischoolie/shared/types").PostDTO[];
    }>;
    updateMoment(ctx: Ctx, mid: string, body: z.output<typeof momentSchema>): Promise<{
        moment: import("@ischoolie/shared/types").MomentDTO;
        items: ({
            post: import("@ischoolie/shared/types").PostDTO;
            unavailable?: undefined;
        } | {
            unavailable: import("@ischoolie/shared/types").UnavailableDTO;
            post?: undefined;
        })[];
        posts: import("@ischoolie/shared/types").PostDTO[];
    }>;
    deleteMoment(ctx: Ctx, mid: string): Promise<{
        deleted: boolean;
    }>;
    publish(ctx: Ctx, mid: string, body: {
        publish: boolean;
    }): Promise<{
        moment: import("@ischoolie/shared/types").MomentDTO;
        items: ({
            post: import("@ischoolie/shared/types").PostDTO;
            unavailable?: undefined;
        } | {
            unavailable: import("@ischoolie/shared/types").UnavailableDTO;
            post?: undefined;
        })[];
        posts: import("@ischoolie/shared/types").PostDTO[];
    }>;
    drafts(ctx: Ctx): Promise<import("@ischoolie/shared/types").DraftDTO[]>;
    newDraft(ctx: Ctx, body: z.output<typeof draftSchema>): Promise<import("@ischoolie/shared/types").DraftDTO>;
    saveDraft(ctx: Ctx, did: string, body: z.output<typeof draftSchema>): Promise<import("@ischoolie/shared/types").DraftDTO>;
    deleteDraft(ctx: Ctx, did: string): Promise<{
        deleted: boolean;
    }>;
    scheduled(ctx: Ctx): Promise<import("@ischoolie/shared/types").ScheduledDTO[]>;
    schedule(ctx: Ctx, body: z.output<typeof scheduleSchema>): Promise<import("@ischoolie/shared/types").ScheduledDTO>;
    reschedule(ctx: Ctx, sid: string, body: z.output<typeof scheduleSchema>): Promise<import("@ischoolie/shared/types").ScheduledDTO>;
    cancel(ctx: Ctx, sid: string): Promise<{
        canceled: boolean;
    }>;
    validate(_body: unknown): {
        ok: boolean;
    };
}
