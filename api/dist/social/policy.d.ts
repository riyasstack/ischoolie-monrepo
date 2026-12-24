/**
 * Central visibility and interaction policy. Pure functions over a ViewerGraph so
 * every surface (feeds, search, detail, quotes, media, lists, moments, APIs)
 * applies the same rules, and so they can be unit tested.
 *
 * Blocking (documented policy):
 *  - Neither party sees the other's posts in feeds, search, notifications, lists or moments.
 *  - Direct URLs show an "unavailable" state. The blocked person cannot follow,
 *    reply to, quote, like, repost, message, or add the blocker to lists.
 *  - Blocking removes follow relationships in both directions.
 * Muting (documented policy):
 *  - Only filters the muter's own experience: Home/Latest, notifications, search
 *    results and conversation replies collapse. Direct URLs and the muted person's
 *    profile still work. The muted account is unaffected and is not told.
 * Protected accounts:
 *  - Posts, media, likes tab, follower/following lists and engagement lists are
 *    visible only to the account itself and its approved followers.
 */
export interface ViewerGraph {
    id: string;
    following: Set<string>;
    followers: Set<string>;
    blocking: Set<string>;
    blockedBy: Set<string>;
    muting: Set<string>;
    requested: Set<string>;
    mutedWords: {
        phraseLower: string;
        inHome: boolean;
        inNotifications: boolean;
    }[];
    topicIds: Set<string>;
}
export interface AuthorLike {
    id: string;
    isProtected: boolean;
    suspended: boolean;
}
export type Access = "ok" | "protected" | "blocked" | "blocked_by" | "suspended";
export declare function authorAccess(v: ViewerGraph, author: AuthorLike): Access;
export interface PostLike {
    id: string;
    authorId: string;
    deletedAt: Date | null;
    author: AuthorLike;
}
export type PostAccess = Access | "deleted";
export declare function postAccess(v: ViewerGraph, post: PostLike): PostAccess;
/** Whether a post should be filtered from the viewer's feeds (Home, Latest, lists, topics). */
export declare function filteredFromFeeds(v: ViewerGraph, post: {
    authorId: string;
    textLower: string;
}): boolean;
export declare function filteredFromNotifications(v: ViewerGraph, actorId: string, textLower: string | null): boolean;
/**
 * Whether a muted phrase appears in the text as whole words, not inside a longer word (in any
 * alphabet). Hashtags and handles match anywhere. Same results as the old app's regular
 * expression, without building one from what people type.
 */
export declare function matches(textLower: string, phraseLower: string): boolean;
export interface RootLike {
    authorId: string;
    replyAudience: "EVERYONE" | "FOLLOWING" | "MENTIONED";
    mentionIds: string[];
    /** Ids the root author follows. */
    authorFollowing?: Set<string>;
}
/**
 * Reply eligibility, evaluated against the conversation root's audience setting
 * (the August 2020 conversation settings):
 *  EVERYONE  — anyone who can see the post.
 *  FOLLOWING — people the root author follows, plus people mentioned.
 *  MENTIONED — only people mentioned in the root post.
 * The root author can always reply in their own conversation.
 */
export declare function replyEligibility(v: ViewerGraph, root: RootLike, rootAuthor: AuthorLike): {
    ok: boolean;
    reason: string | null;
};
/** Whether the viewer may interact (like/repost/quote/bookmark) with an author's post. */
export declare function canInteract(v: ViewerGraph, author: AuthorLike): boolean;
/** Profile-level content gate (posts, media, likes, connections). */
export declare function canViewProfileContent(v: ViewerGraph, author: AuthorLike): boolean;
/** Protected posts cannot be reposted by anyone, including their author (legacy rule). */
export declare function canRepost(v: ViewerGraph, author: AuthorLike): boolean;
