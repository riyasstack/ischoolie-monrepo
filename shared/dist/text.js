"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.RESERVED_HANDLES = exports.HANDLE_RE = exports.MUTED_WORD_MAX = exports.MOMENT_DESC_MAX = exports.MOMENT_TITLE_MAX = exports.POLL_CHOICE_MAX = exports.ALT_MAX = exports.LIST_DESC_MAX = exports.LIST_NAME_MAX = exports.HANDLE_MAX = exports.WEBSITE_MAX = exports.LOCATION_MAX = exports.NAME_MAX = exports.BIO_MAX = exports.DM_MAX = exports.POST_MAX = void 0;
exports.parsePostText = parsePostText;
exports.normalizeText = normalizeText;
exports.extractEntities = extractEntities;
exports.safeHref = safeHref;
exports.displayUrl = displayUrl;
exports.extractMentions = extractMentions;
exports.extractHashtags = extractHashtags;
exports.validateHandle = validateHandle;
exports.graphemeLength = graphemeLength;
exports.matchesMutedPhrase = matchesMutedPhrase;
exports.textDirection = textDirection;
/**
 * Shared client/server text rules.
 *
 * Character counting uses the official twitter-text library (Apache-2.0) with its
 * v3 weighted configuration: most Latin text counts 1 per code point, CJK and emoji
 * sequences count 2, and every URL counts as a fixed 23 characters. This is the
 * legacy 280-weighted-character rule; we never rely on JavaScript `string.length`.
 */
const twitter_text_1 = __importDefault(require("twitter-text"));
exports.POST_MAX = 280;
exports.DM_MAX = 10000;
exports.BIO_MAX = 160;
exports.NAME_MAX = 50;
exports.LOCATION_MAX = 30;
exports.WEBSITE_MAX = 100;
exports.HANDLE_MAX = 15;
exports.LIST_NAME_MAX = 25;
exports.LIST_DESC_MAX = 100;
exports.ALT_MAX = 1000;
exports.POLL_CHOICE_MAX = 25;
exports.MOMENT_TITLE_MAX = 75;
exports.MOMENT_DESC_MAX = 250;
exports.MUTED_WORD_MAX = 100;
function parsePostText(text) {
    const parsed = twitter_text_1.default.parseTweet(text);
    const weightedLength = parsed.weightedLength;
    const trimmedEmpty = text.trim().length === 0;
    return {
        weightedLength,
        remaining: exports.POST_MAX - weightedLength,
        valid: parsed.valid || (trimmedEmpty && weightedLength === 0),
        empty: trimmedEmpty,
        progress: Math.min(1, weightedLength / exports.POST_MAX),
    };
}
/** Normalises line endings and strips control characters except newlines/tabs. */
function normalizeText(text) {
    return text
        .replace(/\r\n?/g, "\n")
        .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
        .normalize("NFC");
}
/** Splits text into renderable entities. Only http(s) URLs become links. */
function extractEntities(text) {
    const raw = twitter_text_1.default.extractEntitiesWithIndices(text, { extractUrlsWithoutProtocol: true });
    const out = [];
    let cursor = 0;
    for (const e of raw) {
        const [start, end] = e.indices;
        if (start < cursor)
            continue;
        if (start > cursor)
            out.push({ type: "text", text: text.slice(cursor, start) });
        const slice = text.slice(start, end);
        if ("screenName" in e && e.screenName) {
            out.push({ type: "mention", text: slice, handle: e.screenName });
        }
        else if ("hashtag" in e && e.hashtag) {
            out.push({ type: "hashtag", text: slice, tag: e.hashtag });
        }
        else if ("cashtag" in e && e.cashtag) {
            out.push({ type: "cashtag", text: slice, tag: e.cashtag });
        }
        else if ("url" in e && e.url) {
            const href = safeHref(e.url);
            if (href)
                out.push({ type: "url", text: slice, href, display: displayUrl(href) });
            else
                out.push({ type: "text", text: slice });
        }
        else {
            out.push({ type: "text", text: slice });
        }
        cursor = end;
    }
    if (cursor < text.length)
        out.push({ type: "text", text: text.slice(cursor) });
    return out;
}
function safeHref(url) {
    const withProto = /^[a-z][a-z0-9+.-]*:/i.test(url) ? url : `https://${url}`;
    try {
        const u = new URL(withProto);
        if (u.protocol !== "http:" && u.protocol !== "https:")
            return null;
        return u.toString();
    }
    catch {
        return null;
    }
}
function displayUrl(href) {
    const s = href.replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/$/, "");
    return s.length > 26 ? `${s.slice(0, 25)}…` : s;
}
function extractMentions(text) {
    return Array.from(new Set(twitter_text_1.default.extractMentions(text).map((m) => m.toLowerCase())));
}
function extractHashtags(text) {
    return Array.from(new Set(twitter_text_1.default.extractHashtags(text).map((h) => h.toLowerCase())));
}
/** Handles: 4–15 chars, letters/digits/underscore, not reserved. */
exports.HANDLE_RE = /^[A-Za-z0-9_]{4,15}$/;
/** First path segments the application owns; profiles can never use these. */
exports.RESERVED_HANDLES = new Set([
    "home", "explore", "search", "search-advanced", "compose", "notifications", "messages", "i",
    "settings", "help", "api", "login", "logout", "signup", "signin", "about", "tos", "privacy",
    "hashtag", "intent", "share", "account", "admin", "static", "_next", "favicon.ico", "brand",
    "seed", "media", "status", "lists", "topics", "moments", "bookmarks", "connect", "offline",
    "support", "root", "ischoolie", "null", "undefined", "institutions", "workspace", "feed", "follower_requests", "display",
    "keyboard_shortcuts", "onboarding", "auth", "guest", "reset", "forgot", "robots.txt", "sitemap.xml", "manifest.webmanifest", "icon.png", "apple-icon.png",
].map((s) => s.toLowerCase()));
function validateHandle(handle) {
    if (!exports.HANDLE_RE.test(handle))
        return "Use 4–15 letters, numbers, or underscores.";
    if (exports.RESERVED_HANDLES.has(handle.toLowerCase()))
        return "That username is reserved.";
    return null;
}
/** Grapheme-aware length for plain fields (names, bios), not posts. */
function graphemeLength(text) {
    if (typeof Intl !== "undefined" && "Segmenter" in Intl) {
        const seg = new Intl.Segmenter(undefined, { granularity: "grapheme" });
        return Array.from(seg.segment(text)).length;
    }
    return Array.from(text).length;
}
/** Case-insensitive whole-phrase match used by muted words. */
function matchesMutedPhrase(textLower, phraseLower) {
    if (!phraseLower)
        return false;
    if (phraseLower.startsWith("#") || phraseLower.startsWith("@"))
        return textLower.includes(phraseLower);
    const escaped = phraseLower.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    // nosemgrep: javascript.lang.security.audit.detect-non-literal-regexp.detect-non-literal-regexp -- the phrase is escaped above, so the pattern is literal text between fixed boundaries (no ReDoS). Reviewed 9 Dec 2026.
    return new RegExp(`(^|[^\\p{L}\\p{N}_])${escaped}($|[^\\p{L}\\p{N}_])`, "u").test(textLower);
}
/** Detects predominantly right-to-left text for `dir` attributes. */
function textDirection(text) {
    const rtl = /[֐-ࣿיִ-﷿ﹰ-﻿]/;
    const ltr = /[A-Za-zÀ-ɏͰ-ϿЀ-ӿ]/;
    const first = text.match(new RegExp(`${rtl.source}|${ltr.source}`));
    if (!first)
        return "auto";
    return rtl.test(first[0]) ? "rtl" : "ltr";
}
//# sourceMappingURL=text.js.map