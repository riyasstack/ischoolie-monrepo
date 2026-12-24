/**
 * Search query language (documented subset of the legacy advanced search):
 *   word word        all words (AND)
 *   "exact phrase"   phrase
 *   a OR b           any of these words
 *   -word            exclude word
 *   #tag             hashtag
 *   from:handle      posts by an account
 *   to:handle        replies to an account
 *   @handle          posts mentioning an account
 *   since:YYYY-MM-DD / until:YYYY-MM-DD   date range (until is exclusive)
 *   filter:media | filter:images | filter:videos | filter:links | filter:replies
 *   -filter:replies  exclude replies
 *   min_faves:N / min_replies:N / min_reposts:N
 *   lang:xx
 */
export interface ParsedQuery {
    all: string[];
    phrases: string[];
    any: string[];
    none: string[];
    hashtags: string[];
    from: string[];
    to: string[];
    mentions: string[];
    since: string | null;
    until: string | null;
    filters: Set<"media" | "images" | "videos" | "links" | "replies">;
    excludeReplies: boolean;
    minFaves: number;
    minReplies: number;
    minReposts: number;
    lang: string | null;
}
export declare function parseSearchQuery(q: string): ParsedQuery;
export interface AdvancedFields {
    allWords: string;
    phrase: string;
    anyWords: string;
    noneWords: string;
    hashtags: string;
    from: string;
    to: string;
    mentioning: string;
    since: string;
    until: string;
    minFaves: string;
    minReplies: string;
    minReposts: string;
    replies: "include" | "only" | "exclude";
    links: boolean;
    media: "any" | "media" | "images" | "videos";
    lang: string;
}
export declare function buildQueryFromAdvanced(f: AdvancedFields): string;
