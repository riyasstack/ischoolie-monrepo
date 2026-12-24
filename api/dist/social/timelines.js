"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.contains = exports.withAuthor = exports.PAGE = void 0;
exports.encode = encode;
exports.decode = decode;
exports.chronoCandidates = chronoCandidates;
exports.materialize = materialize;
exports.publicTimeline = publicTimeline;
exports.latestTimeline = latestTimeline;
exports.homeCandidates = homeCandidates;
exports.engagementAsOf = engagementAsOf;
exports.homeTimeline = homeTimeline;
exports.newPostsSince = newPostsSince;
exports.profileTimeline = profileTimeline;
exports.listTimeline = listTimeline;
exports.topicTimeline = topicTimeline;
exports.bookmarksTimeline = bookmarksTimeline;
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
const drizzle_orm_1 = require("drizzle-orm");
const t = __importStar(require("../db/schema"));
const api_error_1 = require("../common/api-error");
const policy_1 = require("./policy");
const graph_1 = require("./graph");
const serialize_1 = require("./serialize");
const messages_1 = require("./messages");
exports.PAGE = 20;
function encode(o) {
    return Buffer.from(JSON.stringify(o)).toString("base64url");
}
function decode(s) {
    if (!s)
        return null;
    try {
        return JSON.parse(Buffer.from(s, "base64url").toString());
    }
    catch {
        throw new api_error_1.ApiError("VALIDATION", "Invalid cursor.");
    }
}
function beforeCursor(c, cur) {
    if (!cur)
        return true;
    const tt = new Date(cur.t).getTime();
    const ct = c.at.getTime();
    return ct < tt || (ct === tt && c.key < cur.k);
}
/** A post with its author card (the old `postAuthorInclude`). */
exports.withAuthor = { author: graph_1.userCard };
/** `col` (a text[]) shares an element with `values`. */
const overlaps = (col, values) => (0, drizzle_orm_1.sql) `${col} && ${(0, drizzle_orm_1.sql) `ARRAY[${drizzle_orm_1.sql.join(values.map((v) => (0, drizzle_orm_1.sql) `${v}`), (0, drizzle_orm_1.sql) `, `)}]::text[]`}`;
/** Prisma's `contains` on a text column. */
const contains = (col, s) => (0, drizzle_orm_1.sql) `${col} LIKE ${`%${(0, messages_1.likeEscape)(s)}%`}`;
exports.contains = contains;
/** Replies whose parent post is by one of these authors. */
const replyToAuthorIn = (authors) => authors.length ? (0, drizzle_orm_1.sql) `EXISTS (SELECT 1 FROM ${t.post} rt WHERE rt.id = ${t.post.replyToId} AND rt."workspaceId" = ${t.post.workspaceId} AND rt."authorId" IN (${drizzle_orm_1.sql.join(authors.map((a) => (0, drizzle_orm_1.sql) `${a}`), (0, drizzle_orm_1.sql) `, `)}))` : (0, drizzle_orm_1.sql) `false`;
/** Loads chronological candidates (posts + reposts) for a set of authors. */
async function chronoCandidates(s, g, opts) {
    const ws = s.ctx.workspace.id;
    const replyFilter = opts.includeReplies === "none"
        ? (0, drizzle_orm_1.isNull)(t.post.replyToId)
        : opts.includeReplies === "among" || opts.includeReplies === "self"
            ? (0, drizzle_orm_1.or)((0, drizzle_orm_1.isNull)(t.post.replyToId), replyToAuthorIn(opts.authors ?? []))
            : undefined;
    const posts = await s.tx.query.post.findMany({
        where: (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.post.workspaceId, ws), opts.authors ? (0, serialize_1.inIds)(t.post.authorId, opts.authors) : undefined, (0, drizzle_orm_1.isNull)(t.post.deletedAt), opts.before ? (0, drizzle_orm_1.lte)(t.post.createdAt, opts.before) : undefined, replyFilter, opts.mediaOnly ? (0, drizzle_orm_1.sql) `EXISTS (SELECT 1 FROM ${t.postMedia} pm WHERE pm."postId" = ${t.post.id})` : undefined),
        orderBy: [(0, drizzle_orm_1.desc)(t.post.createdAt), (0, drizzle_orm_1.desc)(t.post.id)],
        limit: opts.take,
        with: exports.withAuthor,
    });
    const out = [];
    for (const p of posts) {
        if ((0, policy_1.postAccess)(g, p) !== "ok")
            continue;
        if (opts.applyFeedFilters && (0, policy_1.filteredFromFeeds)(g, p))
            continue;
        out.push({ key: `p:${p.id}`, postId: p.id, at: p.createdAt });
    }
    if (opts.repostersOf?.length) {
        const reposts = await s.tx.query.repost.findMany({
            where: (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.repost.workspaceId, ws), (0, drizzle_orm_1.inArray)(t.repost.userId, opts.repostersOf), opts.before ? (0, drizzle_orm_1.lte)(t.repost.createdAt, opts.before) : undefined, (0, drizzle_orm_1.sql) `EXISTS (SELECT 1 FROM ${t.post} rp WHERE rp.id = ${t.repost.postId} AND rp."deletedAt" IS NULL)`),
            orderBy: [(0, drizzle_orm_1.desc)(t.repost.createdAt)],
            limit: opts.take,
            with: { user: graph_1.userCard, post: { with: exports.withAuthor } },
        });
        for (const r of reposts) {
            if ((0, policy_1.postAccess)(g, r.post) !== "ok")
                continue;
            // In feeds, don't resurface the viewer's own posts via other people's reposts.
            if (opts.applyFeedFilters && ((0, policy_1.filteredFromFeeds)(g, r.post) || g.muting.has(r.userId) || (r.post.authorId === g.id && r.userId !== g.id)))
                continue;
            out.push({ key: `r:${r.userId}:${r.postId}`, postId: r.postId, at: r.createdAt, context: { type: "repost", by: (0, graph_1.toUserDTO)(r.user) } });
        }
    }
    return out;
}
async function finishChrono(s, g, cands, cursor, opts = {}) {
    const sorted = cands
        .filter((c) => beforeCursor(c, cursor))
        .sort((a, b) => b.at.getTime() - a.at.getTime() || (a.key < b.key ? 1 : a.key > b.key ? -1 : 0));
    // Deduplicate: a post appears once per page (the newest entry wins).
    const seen = new Set();
    const page = [];
    for (const c of sorted) {
        if (seen.has(c.postId))
            continue;
        seen.add(c.postId);
        page.push(c);
        if (page.length === exports.PAGE)
            break;
    }
    const last = page[exports.PAGE - 1];
    return materialize(s, g, page, page.length === exports.PAGE && last ? encode({ t: last.at.toISOString(), k: last.key }) : null, opts);
}
async function materialize(s, g, page, nextCursor, opts = {}) {
    const ids = page.map((c) => c.postId);
    const map = await (0, serialize_1.serializePosts)(s.tx, s.ctx, g, ids);
    // Optional parent context for replies (conversation module).
    const parentIds = [];
    if (opts.parents) {
        for (const id of ids) {
            const p = map.get(id);
            if ((0, serialize_1.isPost)(p) && p.replyToId)
                parentIds.push(p.replyToId);
        }
    }
    const parentMap = parentIds.length ? await (0, serialize_1.serializePosts)(s.tx, s.ctx, g, parentIds) : new Map();
    const posts = [];
    const entries = [];
    const included = new Set();
    for (const c of page) {
        const p = map.get(c.postId);
        if (!(0, serialize_1.isPost)(p))
            continue;
        let parentId;
        if (opts.parents && p.replyToId && !c.context) {
            const parent = parentMap.get(p.replyToId);
            if ((0, serialize_1.isPost)(parent) && !(0, policy_1.filteredFromFeeds)(g, { authorId: parent.author.id, textLower: parent.text.toLowerCase() })) {
                parentId = parent.id;
                if (!included.has(parent.id)) {
                    posts.push(parent);
                    included.add(parent.id);
                }
            }
        }
        if (!included.has(p.id)) {
            posts.push(p);
            included.add(p.id);
        }
        entries.push({ key: c.key, postId: p.id, context: c.context, parentId, sortAt: c.at.toISOString() });
    }
    return { entries, posts, nextCursor };
}
// --------------------------------------------------------------------------------
/** Guests follow nobody: their Home is the public timeline (newest original public posts). */
async function publicTimeline(s, cursorStr) {
    const g = await (0, graph_1.loadViewerGraph)(s.tx, s.ctx);
    const cursor = decode(cursorStr);
    const cands = await chronoCandidates(s, g, { authors: null, includeReplies: "none", before: cursor ? new Date(cursor.t) : null, take: exports.PAGE * 3, applyFeedFilters: true });
    return finishChrono(s, g, cands, cursor, { parents: false });
}
async function latestTimeline(s, cursorStr) {
    if (!s.ctx.member)
        return publicTimeline(s, cursorStr);
    const g = await (0, graph_1.loadViewerGraph)(s.tx, s.ctx);
    const cursor = decode(cursorStr);
    const authors = [g.id, ...g.following].filter((id) => !g.muting.has(id) || id === g.id);
    const cands = await chronoCandidates(s, g, {
        authors,
        repostersOf: [...g.following, g.id],
        includeReplies: "among",
        before: cursor ? new Date(cursor.t) : null,
        take: exports.PAGE * 3,
        applyFeedFilters: true,
    });
    return finishChrono(s, g, cands, cursor, { parents: true });
}
async function countUpTo(s, table, ids, asOf) {
    const rows = await s.tx
        .select({ k: table.postId, n: (0, drizzle_orm_1.count)() })
        .from(table)
        .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(table.workspaceId, s.ctx.workspace.id), (0, serialize_1.inIds)(table.postId, ids), (0, drizzle_orm_1.lte)(table.createdAt, asOf)))
        .groupBy(table.postId);
    return new Map(rows.map((r) => [r.k, Number(r.n)]));
}
/**
 * Home's candidates from the 14 days before `asOf`, with how much each source counts: the followed
 * pool (1), public posts matching followed topics (0.55) and public posts liked by 2+ followed
 * accounts (0.45). The feed (feed.ts) starts from the same candidates.
 */
async function homeCandidates(s, g, asOf) {
    const ws = s.ctx.workspace.id;
    const since = new Date(asOf.getTime() - 14 * 86400_000);
    const authors = [g.id, ...g.following];
    const followed = await chronoCandidates(s, g, { authors, repostersOf: [...g.following], includeReplies: "among", before: asOf, take: 300, applyFeedFilters: true });
    const source = new Map();
    const recent = followed.filter((c) => c.at >= since);
    for (const c of recent)
        source.set(c.key, 1);
    // Topic matches from accounts the viewer doesn't follow.
    const topics = g.topicIds.size
        ? await s.tx.select({ slug: t.topic.slug, name: t.topic.name, keywords: t.topic.keywords }).from(t.topic).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.topic.workspaceId, ws), (0, drizzle_orm_1.inArray)(t.topic.id, [...g.topicIds])))
        : [];
    const topicCands = [];
    if (topics.length) {
        const pool = await s.tx.query.post.findMany({
            where: (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.post.workspaceId, ws), (0, drizzle_orm_1.isNull)(t.post.deletedAt), (0, drizzle_orm_1.isNull)(t.post.replyToId), (0, drizzle_orm_1.gte)(t.post.createdAt, since), (0, drizzle_orm_1.lte)(t.post.createdAt, asOf), (0, drizzle_orm_1.sql) `${t.post.authorId} NOT IN (${drizzle_orm_1.sql.join(authors.map((a) => (0, drizzle_orm_1.sql) `${a}`), (0, drizzle_orm_1.sql) `, `)})`),
            with: exports.withAuthor,
            limit: 400,
        });
        for (const p of pool) {
            if ((0, policy_1.postAccess)(g, p) !== "ok" || (0, policy_1.filteredFromFeeds)(g, p))
                continue;
            const tp = topics.find((tp) => (tp.keywords ?? []).some((k) => p.textLower.includes(k.toLowerCase())) || (p.hashtags ?? []).some((h) => (tp.keywords ?? []).includes(h)));
            if (!tp)
                continue;
            const key = `t:${p.id}`;
            topicCands.push({ key, postId: p.id, at: p.createdAt, context: { type: "topic", topic: { slug: tp.slug, name: tp.name } } });
            source.set(key, 0.55);
        }
    }
    // Posts liked by 2+ followed accounts (from outside the follow graph).
    const following = [...g.following];
    const likedRows = following.length
        ? await s.tx
            .select({ postId: t.like.postId })
            .from(t.like)
            .innerJoin(t.post, (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.post.id, t.like.postId), (0, drizzle_orm_1.eq)(t.post.workspaceId, t.like.workspaceId)))
            .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.like.workspaceId, ws), (0, drizzle_orm_1.inArray)(t.like.userId, following), (0, drizzle_orm_1.gte)(t.like.createdAt, since), (0, drizzle_orm_1.lte)(t.like.createdAt, asOf), (0, drizzle_orm_1.sql) `${t.post.authorId} NOT IN (${drizzle_orm_1.sql.join(authors.map((a) => (0, drizzle_orm_1.sql) `${a}`), (0, drizzle_orm_1.sql) `, `)})`, (0, drizzle_orm_1.isNull)(t.post.deletedAt), (0, drizzle_orm_1.isNull)(t.post.replyToId)))
            .groupBy(t.like.postId)
            .having((0, drizzle_orm_1.sql) `count(*) >= 2`)
        : [];
    const likedCands = [];
    if (likedRows.length) {
        const rows = await s.tx.query.post.findMany({ where: (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.post.workspaceId, ws), (0, drizzle_orm_1.inArray)(t.post.id, likedRows.map((r) => r.postId))), with: exports.withAuthor });
        const likers = await s.tx.query.like.findMany({
            where: (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.like.workspaceId, ws), (0, serialize_1.inIds)(t.like.postId, rows.map((r) => r.id)), (0, drizzle_orm_1.inArray)(t.like.userId, following)),
            with: { user: graph_1.userCard },
            orderBy: [(0, drizzle_orm_1.desc)(t.like.createdAt)],
        });
        for (const p of rows) {
            if ((0, policy_1.postAccess)(g, p) !== "ok" || (0, policy_1.filteredFromFeeds)(g, p))
                continue;
            const by = likers.find((l) => l.postId === p.id);
            if (!by)
                continue;
            const key = `l:${p.id}`;
            likedCands.push({ key, postId: p.id, at: p.createdAt, context: { type: "liked", by: (0, graph_1.toUserDTO)(by.user) } });
            source.set(key, 0.45);
        }
    }
    return { cands: [...recent, ...topicCands, ...likedCands], source };
}
/** likes + 2·reposts + replies of each post, counted as of `asOf`. */
async function engagementAsOf(s, ids, asOf) {
    const ws = s.ctx.workspace.id;
    const L = await countUpTo(s, t.like, ids, asOf);
    const R = await countUpTo(s, t.repost, ids, asOf);
    const replyRows = await s.tx
        .select({ k: t.post.replyToId, n: (0, drizzle_orm_1.count)() })
        .from(t.post)
        .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.post.workspaceId, ws), (0, serialize_1.inIds)(t.post.replyToId, ids), (0, drizzle_orm_1.isNull)(t.post.deletedAt), (0, drizzle_orm_1.lte)(t.post.createdAt, asOf)))
        .groupBy(t.post.replyToId);
    const Rp = new Map(replyRows.map((r) => [r.k, Number(r.n)]));
    return new Map(ids.map((id) => [id, (L.get(id) ?? 0) + 2 * (R.get(id) ?? 0) + (Rp.get(id) ?? 0)]));
}
async function homeTimeline(s, cursorStr) {
    if (!s.ctx.member)
        return publicTimeline(s, cursorStr);
    const g = await (0, graph_1.loadViewerGraph)(s.tx, s.ctx);
    const cur = decode(cursorStr);
    const asOf = cur ? new Date(cur.asOf) : new Date();
    const offset = cur?.o ?? 0;
    const { cands: all, source } = await homeCandidates(s, g, asOf);
    const E = await engagementAsOf(s, Array.from(new Set(all.map((c) => c.postId))), asOf);
    const HALF_LIFE_H = 18;
    const score = (c) => {
        const ageH = Math.max(0, (asOf.getTime() - c.at.getTime()) / 3600_000);
        return Math.pow(0.5, ageH / HALF_LIFE_H) * (1 + 0.25 * Math.log1p(E.get(c.postId) ?? 0)) * (source.get(c.key) ?? 1);
    };
    const ranked = all
        .map((c) => ({ c, s: score(c) }))
        .sort((a, b) => b.s - a.s || (a.c.key < b.c.key ? -1 : 1))
        .map((x) => x.c);
    const seen = new Set();
    const deduped = ranked.filter((c) => (seen.has(c.postId) ? false : (seen.add(c.postId), true)));
    const page = deduped.slice(offset, offset + exports.PAGE);
    const next = offset + exports.PAGE < deduped.length ? encode({ asOf: asOf.toISOString(), o: offset + exports.PAGE }) : null;
    const res = await materialize(s, g, page, next, { parents: true });
    res.note = "Ranked by recency, engagement and your followed topics.";
    return res;
}
/** Count of posts newer than `since` that would appear in Latest (for "Show new posts"). */
async function newPostsSince(s, since) {
    if (!s.ctx.member)
        return { count: 0, authors: [] };
    const g = await (0, graph_1.loadViewerGraph)(s.tx, s.ctx);
    const sinceDate = new Date(since);
    if (Number.isNaN(sinceDate.getTime()))
        throw new api_error_1.ApiError("VALIDATION", "Invalid date.");
    const rows = await s.tx.query.post.findMany({
        where: (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.post.workspaceId, s.ctx.workspace.id), (0, serialize_1.inIds)(t.post.authorId, [...g.following]), (0, drizzle_orm_1.isNull)(t.post.deletedAt), (0, drizzle_orm_1.sql) `${t.post.createdAt} > ${sinceDate}`, (0, drizzle_orm_1.or)((0, drizzle_orm_1.isNull)(t.post.replyToId), replyToAuthorIn([...g.following, g.id]))),
        with: exports.withAuthor,
        orderBy: [(0, drizzle_orm_1.desc)(t.post.createdAt)],
        limit: 50,
    });
    const visible = rows.filter((p) => (0, policy_1.postAccess)(g, p) === "ok" && !(0, policy_1.filteredFromFeeds)(g, p));
    return { count: visible.length, authors: visible.slice(0, 3).map((p) => (0, graph_1.toUserDTO)(p.author)) };
}
// ------------------------------- profiles ---------------------------------------
async function profileTarget(s, g, handle) {
    const user = await s.tx.query.user.findFirst({
        where: (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.user.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.eq)(t.user.handleLower, handle.toLowerCase())),
        columns: { ...graph_1.userColumns, pinnedPostId: true },
        with: graph_1.userWith,
    });
    if (!user)
        throw (0, api_error_1.notFound)("That account");
    if (!(0, policy_1.canViewProfileContent)(g, user))
        throw new api_error_1.ApiError(user.isProtected ? "PROTECTED" : "FORBIDDEN", "These posts are not available.");
    return user;
}
async function profileTimeline(s, handle, tab, cursorStr) {
    const g = await (0, graph_1.loadViewerGraph)(s.tx, s.ctx);
    const user = await profileTarget(s, g, handle);
    const cursor = decode(cursorStr);
    if (tab === "likes") {
        const rows = await s.tx.query.like.findMany({
            where: (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.like.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.eq)(t.like.userId, user.id), (0, drizzle_orm_1.sql) `EXISTS (SELECT 1 FROM ${t.post} lp WHERE lp.id = ${t.like.postId} AND lp."deletedAt" IS NULL)`, cursor ? (0, drizzle_orm_1.lte)(t.like.createdAt, new Date(cursor.t)) : undefined),
            orderBy: [(0, drizzle_orm_1.desc)(t.like.createdAt), (0, drizzle_orm_1.desc)(t.like.postId)],
            limit: exports.PAGE * 2,
            with: { post: { with: exports.withAuthor } },
        });
        const cands = rows.filter((r) => (0, policy_1.postAccess)(g, r.post) === "ok").map((r) => ({ key: `k:${r.postId}`, postId: r.postId, at: r.createdAt }));
        return finishChrono(s, g, cands, cursor);
    }
    const cands = await chronoCandidates(s, g, {
        authors: [user.id],
        repostersOf: tab === "media" ? undefined : [user.id],
        includeReplies: tab === "with_replies" ? "all" : tab === "media" ? "all" : "self",
        before: cursor ? new Date(cursor.t) : null,
        take: exports.PAGE * 2,
        mediaOnly: tab === "media",
        applyFeedFilters: false,
    });
    const page = await finishChrono(s, g, cands, cursor);
    // Pinned post first on the first page of Posts.
    if (tab === "posts" && !cursor && user.pinnedPostId) {
        const map = await (0, serialize_1.serializePosts)(s.tx, s.ctx, g, [user.pinnedPostId]);
        const pinned = map.get(user.pinnedPostId);
        if ((0, serialize_1.isPost)(pinned)) {
            page.entries = page.entries.filter((e) => !(e.postId === pinned.id && !e.context));
            page.entries.unshift({ key: `pin:${pinned.id}`, postId: pinned.id, context: { type: "pinned" }, sortAt: pinned.createdAt });
            if (!page.posts.some((p) => p.id === pinned.id))
                page.posts.push(pinned);
        }
    }
    return page;
}
// ------------------------------- lists ------------------------------------------
async function listTimeline(s, listId, cursorStr) {
    const g = await (0, graph_1.loadViewerGraph)(s.tx, s.ctx);
    const list = await s.tx.query.list.findFirst({
        where: (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.list.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.eq)(t.list.id, listId)),
        with: { members: { columns: { userId: true } }, owner: graph_1.userCard },
    });
    if (!list || (list.isPrivate && list.ownerId !== g.id))
        throw (0, api_error_1.notFound)("That circle");
    if (list.ownerId !== g.id && (g.blockedBy.has(list.ownerId) || g.blocking.has(list.ownerId)))
        throw (0, api_error_1.notFound)("That circle");
    const cursor = decode(cursorStr);
    const members = list.members.map((m) => m.userId);
    if (!members.length)
        return { entries: [], posts: [], nextCursor: null };
    const cands = await chronoCandidates(s, g, {
        authors: members,
        repostersOf: members,
        includeReplies: "among",
        before: cursor ? new Date(cursor.t) : null,
        take: exports.PAGE * 3,
        applyFeedFilters: true,
    });
    return finishChrono(s, g, cands, cursor);
}
// ------------------------------- topics -----------------------------------------
async function topicTimeline(s, slug, cursorStr) {
    const g = await (0, graph_1.loadViewerGraph)(s.tx, s.ctx);
    const [topic] = await s.tx.select().from(t.topic).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.topic.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.eq)(t.topic.slug, slug))).limit(1);
    if (!topic)
        throw (0, api_error_1.notFound)("That interest");
    const cursor = decode(cursorStr);
    const keywords = topic.keywords ?? [];
    const rows = await s.tx.query.post.findMany({
        where: (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.post.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.isNull)(t.post.deletedAt), (0, drizzle_orm_1.isNull)(t.post.replyToId), cursor ? (0, drizzle_orm_1.lte)(t.post.createdAt, new Date(cursor.t)) : undefined, (0, drizzle_orm_1.or)(...keywords.map((k) => (0, exports.contains)(t.post.textLower, k.toLowerCase())), keywords.length ? overlaps(t.post.hashtags, keywords) : (0, drizzle_orm_1.sql) `false`)),
        orderBy: [(0, drizzle_orm_1.desc)(t.post.createdAt), (0, drizzle_orm_1.desc)(t.post.id)],
        limit: exports.PAGE * 2,
        with: exports.withAuthor,
    });
    const cands = rows.filter((p) => (0, policy_1.postAccess)(g, p) === "ok" && !(0, policy_1.filteredFromFeeds)(g, p)).map((p) => ({ key: `p:${p.id}`, postId: p.id, at: p.createdAt }));
    return finishChrono(s, g, cands, cursor);
}
// ------------------------------- bookmarks --------------------------------------
async function bookmarksTimeline(s, cursorStr) {
    const g = await (0, graph_1.loadViewerGraph)(s.tx, s.ctx);
    const cursor = decode(cursorStr);
    const rows = await s.tx.query.bookmark.findMany({
        where: (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.bookmark.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.eq)(t.bookmark.userId, g.id), cursor ? (0, drizzle_orm_1.lte)(t.bookmark.createdAt, new Date(cursor.t)) : undefined),
        orderBy: [(0, drizzle_orm_1.desc)(t.bookmark.createdAt), (0, drizzle_orm_1.desc)(t.bookmark.postId)],
        limit: exports.PAGE * 2,
        with: { post: { with: exports.withAuthor } },
    });
    // Deleted or newly inaccessible bookmarks are skipped (no content leaks) and counted.
    let unavailable = 0;
    const cands = [];
    for (const r of rows) {
        if ((0, policy_1.postAccess)(g, r.post) !== "ok") {
            unavailable++;
            continue;
        }
        cands.push({ key: `b:${r.postId}`, postId: r.postId, at: r.createdAt });
    }
    const page = await finishChrono(s, g, cands, cursor);
    return { ...page, unavailable };
}
//# sourceMappingURL=timelines.js.map