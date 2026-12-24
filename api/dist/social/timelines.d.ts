/**
 * Timelines. Ported from web/src/server/services/timelines.ts, same rules:
 *
 * Latest: posts by the viewer and accounts they follow (plus replies among them) and reposts by
 * followed accounts, strictly newest first. No recommendations.
 *
 * Home (documented, deterministic ranking):
 *   candidates = Latest pool from the last 14 days
 *              + public posts matching followed topics (labelled with the topic)
 *              + public posts liked by 2+ people the viewer follows ("liked" context)
 *   score = recency (half-life 18h) × (1 + 0.25·ln(1 + likes + 2·reposts + replies)) × source weight
 *   Engagement is counted as of the first page's `asOf`, so paging is stable while new posts arrive.
 * Both honour visibility, blocks, mutes and muted words.
 *
 * The app shows neither any more: since 22 December 2026 it shows one automatic feed (feed.ts),
 * which starts from Home's candidates. These two stay for app copies that haven't updated yet.
 */
import { type SQL } from "drizzle-orm";
import * as t from "../db/schema";
import type { EntryContext, TimelinePage } from "@ischoolie/shared/types";
import { type ViewerGraph } from "./policy";
import type { Scope } from "./scope";
export declare const PAGE = 20;
export interface Cand {
    key: string;
    postId: string;
    at: Date;
    context?: EntryContext;
}
export declare function encode(o: unknown): string;
export declare function decode<T>(s: string | null | undefined): T | null;
/** A post with its author card (the old `postAuthorInclude`). */
export declare const withAuthor: {
    readonly author: {
        readonly columns: {
            readonly id: true;
            readonly handle: true;
            readonly displayName: true;
            readonly avatarMediaId: true;
            readonly isProtected: true;
            readonly demoTeamBadge: true;
            readonly suspended: true;
        };
        readonly with: {
            readonly officialInstitution: {
                readonly columns: {
                    readonly slug: true;
                    readonly name: true;
                    readonly status: true;
                };
            };
        };
    };
};
/** Prisma's `contains` on a text column. */
export declare const contains: (col: typeof t.post.textLower | typeof t.user.handleLower, s: string) => SQL<unknown>;
/** Loads chronological candidates (posts + reposts) for a set of authors. */
export declare function chronoCandidates(s: Scope, g: ViewerGraph, opts: {
    authors: string[] | null;
    repostersOf?: string[];
    includeReplies: "none" | "among" | "all" | "self";
    before: Date | null;
    take: number;
    mediaOnly?: boolean;
    applyFeedFilters: boolean;
}): Promise<Cand[]>;
export declare function materialize(s: Scope, g: ViewerGraph, page: Cand[], nextCursor: string | null, opts?: {
    parents?: boolean;
}): Promise<TimelinePage>;
/** Guests follow nobody: their Home is the public timeline (newest original public posts). */
export declare function publicTimeline(s: Scope, cursorStr?: string | null): Promise<TimelinePage>;
export declare function latestTimeline(s: Scope, cursorStr?: string | null): Promise<TimelinePage>;
export type HomeCursor = {
    asOf: string;
    o: number;
};
/**
 * Home's candidates from the 14 days before `asOf`, with how much each source counts: the followed
 * pool (1), public posts matching followed topics (0.55) and public posts liked by 2+ followed
 * accounts (0.45). The feed (feed.ts) starts from the same candidates.
 */
export declare function homeCandidates(s: Scope, g: ViewerGraph, asOf: Date): Promise<{
    cands: Cand[];
    source: Map<string, number>;
}>;
/** likes + 2·reposts + replies of each post, counted as of `asOf`. */
export declare function engagementAsOf(s: Scope, ids: string[], asOf: Date): Promise<Map<string, number>>;
export declare function homeTimeline(s: Scope, cursorStr?: string | null): Promise<TimelinePage>;
/** Count of posts newer than `since` that would appear in Latest (for "Show new posts"). */
export declare function newPostsSince(s: Scope, since: string): Promise<{
    count: number;
    authors: import("@ischoolie/shared/types").UserDTO[];
}>;
export declare function profileTimeline(s: Scope, handle: string, tab: "posts" | "with_replies" | "media" | "likes", cursorStr?: string | null): Promise<TimelinePage>;
export declare function listTimeline(s: Scope, listId: string, cursorStr?: string | null): Promise<TimelinePage>;
export declare function topicTimeline(s: Scope, slug: string, cursorStr?: string | null): Promise<TimelinePage>;
export declare function bookmarksTimeline(s: Scope, cursorStr?: string | null): Promise<TimelinePage & {
    unavailable: number;
}>;
