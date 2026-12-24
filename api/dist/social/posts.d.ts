import type { Tx } from "../db/tx";
import type { Ctx } from "../auth/access";
import type { ComposePayload, PostDTO, PostDetailDTO, UnavailableDTO, UserListItem } from "@ischoolie/shared/types";
import type { Scope } from "./scope";
export declare const rid: () => string;
/** Records a pending link card and queues the fetch for the worker (once per workspace + URL). */
export declare function requestPreview(db: Tx, workspaceId: string, url: string, requestedBy: string): Promise<void>;
export interface PublishOptions {
    /** Idempotency key from the client; retries return the original posts. */
    clientKey?: string;
    /** Unique publication key prefix for scheduled publication. */
    publicationKey?: string;
}
/** Validates and creates a post or thread inside `tx`. Returns created ids in order. */
export declare function publishThread(tx: Tx, ctx: Ctx, payload: ComposePayload, opts: PublishOptions): Promise<string[]>;
export declare function createPost(s: Scope, payload: ComposePayload & {
    clientKey: string;
}): Promise<PostDTO[]>;
export declare function setLike(s: Scope, postId: string, on: boolean): Promise<PostDTO>;
export declare function setRepost(s: Scope, postId: string, on: boolean): Promise<PostDTO>;
export declare function setBookmark(s: Scope, postId: string, on: boolean): Promise<PostDTO>;
export declare function clearBookmarks(s: Scope): Promise<{
    removed: number;
}>;
export declare function setPinned(s: Scope, postId: string, on: boolean): Promise<{
    pinnedPostId: string | null;
}>;
export declare function deletePost(s: Scope, postId: string): Promise<{
    deleted: boolean;
}>;
export declare function setHiddenReply(s: Scope, postId: string, hidden: boolean): Promise<PostDTO>;
export declare function setConversationMute(s: Scope, postId: string, muted: boolean): Promise<PostDTO>;
export declare function vote(s: Scope, postId: string, optionId: string): Promise<PostDTO>;
export declare function getPost(s: Scope, postId: string): Promise<PostDTO | UnavailableDTO>;
export declare function postDetail(s: Scope, postId: string, opts: {
    cursor?: string | null;
    hidden?: boolean;
}): Promise<PostDetailDTO>;
export declare const likedBy: (s: Scope, postId: string, cursor?: string | null) => Promise<{
    items: UserListItem[];
    nextCursor: string | null;
}>;
export declare const repostedBy: (s: Scope, postId: string, cursor?: string | null) => Promise<{
    items: UserListItem[];
    nextCursor: string | null;
}>;
export declare function quotesOf(s: Scope, postId: string, cursor?: string | null): Promise<{
    entries: {
        key: string;
        postId: string;
        sortAt: string;
    }[];
    posts: PostDTO[];
    nextCursor: string | null;
}>;
/** Owner-only activity, computed from recorded events. No impressions are fabricated. */
export declare function postActivity(s: Scope, postId: string): Promise<{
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
