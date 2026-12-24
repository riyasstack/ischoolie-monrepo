import type { TimelinePage, TrendDTO, UserListItem } from "@ischoolie/shared/types";
import type { Scope } from "./scope";
export type SearchTab = "top" | "live" | "user" | "image" | "video";
export declare function searchPosts(s: Scope, query: string, tab: SearchTab, cursor?: string | null): Promise<TimelinePage>;
export declare function searchPeople(s: Scope, query: string, cursor?: string | null): Promise<{
    items: UserListItem[];
    nextCursor: string | null;
}>;
/** Typeahead: people, hashtags, topics and institutions matching a prefix. */
export declare function typeahead(s: Scope, query: string): Promise<{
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
export declare function recordRecentSearch(s: Scope, query: string): Promise<void>;
export declare function searchHistory(s: Scope): Promise<{
    recent: {
        id: string;
        query: string;
    }[];
    saved: {
        id: string;
        query: string;
    }[];
}>;
export declare function clearRecentSearches(s: Scope, id?: string): Promise<{
    recent: {
        id: string;
        query: string;
    }[];
    saved: {
        id: string;
        query: string;
    }[];
}>;
export declare function saveSearch(s: Scope, query: string, on: boolean): Promise<{
    recent: {
        id: string;
        query: string;
    }[];
    saved: {
        id: string;
        query: string;
    }[];
}>;
/**
 * What's buzzing: hashtags counted from real posts of the last 7 days, used by at least two people.
 * Without such posts the list is empty, and the apps hide the box.
 *
 * Nothing is made up. The old site added a "curated" list of invented topics ("Science fair ·
 * Registration closes Friday", 0 posts); this server had a copy until 23 December 2026. Only those
 * had a subject, so the subject lists older apps still ask for ("Learning", "Sports"…) are empty.
 */
export declare function trends(s: Scope, category?: string | null): Promise<TrendDTO[]>;
