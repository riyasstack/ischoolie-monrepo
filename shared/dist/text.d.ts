export declare const POST_MAX = 280;
export declare const DM_MAX = 10000;
export declare const BIO_MAX = 160;
export declare const NAME_MAX = 50;
export declare const LOCATION_MAX = 30;
export declare const WEBSITE_MAX = 100;
export declare const HANDLE_MAX = 15;
export declare const LIST_NAME_MAX = 25;
export declare const LIST_DESC_MAX = 100;
export declare const ALT_MAX = 1000;
export declare const POLL_CHOICE_MAX = 25;
export declare const MOMENT_TITLE_MAX = 75;
export declare const MOMENT_DESC_MAX = 250;
export declare const MUTED_WORD_MAX = 100;
export interface ParsedText {
    weightedLength: number;
    remaining: number;
    valid: boolean;
    empty: boolean;
    /** 0..1 progress for the circular counter */
    progress: number;
}
export declare function parsePostText(text: string): ParsedText;
/** Normalises line endings and strips control characters except newlines/tabs. */
export declare function normalizeText(text: string): string;
export type Entity = {
    type: "text";
    text: string;
} | {
    type: "mention";
    text: string;
    handle: string;
} | {
    type: "hashtag";
    text: string;
    tag: string;
} | {
    type: "cashtag";
    text: string;
    tag: string;
} | {
    type: "url";
    text: string;
    href: string;
    display: string;
};
/** Splits text into renderable entities. Only http(s) URLs become links. */
export declare function extractEntities(text: string): Entity[];
export declare function safeHref(url: string): string | null;
export declare function displayUrl(href: string): string;
export declare function extractMentions(text: string): string[];
export declare function extractHashtags(text: string): string[];
/** Handles: 4–15 chars, letters/digits/underscore, not reserved. */
export declare const HANDLE_RE: RegExp;
/** First path segments the application owns; profiles can never use these. */
export declare const RESERVED_HANDLES: Set<string>;
export declare function validateHandle(handle: string): string | null;
/** Grapheme-aware length for plain fields (names, bios), not posts. */
export declare function graphemeLength(text: string): number;
/** Case-insensitive whole-phrase match used by muted words. */
export declare function matchesMutedPhrase(textLower: string, phraseLower: string): boolean;
/** Detects predominantly right-to-left text for `dir` attributes. */
export declare function textDirection(text: string): "rtl" | "ltr" | "auto";
