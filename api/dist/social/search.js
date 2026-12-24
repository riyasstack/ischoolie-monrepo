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
exports.searchPosts = searchPosts;
exports.searchPeople = searchPeople;
exports.typeahead = typeahead;
exports.recordRecentSearch = recordRecentSearch;
exports.searchHistory = searchHistory;
exports.clearRecentSearches = clearRecentSearches;
exports.saveSearch = saveSearch;
exports.trends = trends;
/**
 * Search (posts and people), typeahead, recent and saved searches, and trends. Ported from
 * web/src/server/services/search.ts; same query language (shared/search-query) and answers, except
 * that trends have no made-up topics (see trends below).
 */
const drizzle_orm_1 = require("drizzle-orm");
const t = __importStar(require("../db/schema"));
const api_error_1 = require("../common/api-error");
const search_query_1 = require("@ischoolie/shared/search-query");
const policy_1 = require("./policy");
const graph_1 = require("./graph");
const serialize_1 = require("./serialize");
const messages_1 = require("./messages");
const posts_1 = require("./posts");
const PAGE = 20;
const has = (s) => (0, drizzle_orm_1.sql) `${t.post.textLower} LIKE ${`%${(0, messages_1.likeEscape)(s)}%`}`;
const withMediaKind = (kinds) => kinds
    ? (0, drizzle_orm_1.sql) `EXISTS (SELECT 1 FROM ${t.postMedia} pm JOIN ${t.mediaAsset} ma ON ma.id = pm."mediaId" WHERE pm."postId" = ${t.post.id} AND ma.kind::text IN (${drizzle_orm_1.sql.join(kinds.map((k) => (0, drizzle_orm_1.sql) `${k}`), (0, drizzle_orm_1.sql) `, `)}))`
    : (0, drizzle_orm_1.sql) `EXISTS (SELECT 1 FROM ${t.postMedia} pm WHERE pm."postId" = ${t.post.id})`;
/** The post filter a parsed query describes (the old postWhere). */
function postWhere(ws, q, userIds) {
    const all = [(0, drizzle_orm_1.eq)(t.post.workspaceId, ws), (0, drizzle_orm_1.isNull)(t.post.deletedAt)];
    for (const w of q.all)
        all.push(has(w));
    for (const p of q.phrases)
        all.push(has(p));
    if (q.any.length)
        all.push((0, drizzle_orm_1.or)(...q.any.map(has)));
    for (const n of q.none)
        all.push((0, drizzle_orm_1.sql) `NOT (${has(n)})`);
    for (const h of q.hashtags)
        all.push((0, drizzle_orm_1.sql) `${h} = ANY(${t.post.hashtags})`);
    const idOf = (h) => userIds.get(h) ?? "__none__";
    if (q.from.length)
        all.push((0, drizzle_orm_1.inArray)(t.post.authorId, q.from.map(idOf)));
    if (q.to.length)
        all.push((0, drizzle_orm_1.sql) `EXISTS (SELECT 1 FROM ${t.post} rp WHERE rp.id = ${t.post.replyToId} AND rp."authorId" IN (${drizzle_orm_1.sql.join(q.to.map((h) => (0, drizzle_orm_1.sql) `${idOf(h)}`), (0, drizzle_orm_1.sql) `, `)}))`);
    for (const m of q.mentions)
        all.push((0, drizzle_orm_1.sql) `EXISTS (SELECT 1 FROM ${t.mention} mn WHERE mn."postId" = ${t.post.id} AND mn."userId" = ${idOf(m)})`);
    if (q.since)
        all.push((0, drizzle_orm_1.sql) `${t.post.createdAt} >= ${new Date(`${q.since}T00:00:00Z`)}`);
    if (q.until)
        all.push((0, drizzle_orm_1.sql) `${t.post.createdAt} < ${new Date(`${q.until}T00:00:00Z`)}`);
    if (q.filters.has("replies"))
        all.push((0, drizzle_orm_1.isNotNull)(t.post.replyToId));
    if (q.excludeReplies)
        all.push((0, drizzle_orm_1.isNull)(t.post.replyToId));
    if (q.filters.has("media"))
        all.push(withMediaKind(null));
    if (q.filters.has("images"))
        all.push(withMediaKind(["IMAGE", "GIF"]));
    if (q.filters.has("videos"))
        all.push(withMediaKind(["VIDEO"]));
    if (q.filters.has("links"))
        all.push((0, drizzle_orm_1.or)(has("http://"), has("https://")));
    if (q.lang)
        all.push((0, drizzle_orm_1.eq)(t.post.lang, q.lang));
    return all;
}
async function searchPosts(s, query, tab, cursor) {
    await s.limit(`search:${s.ctx.actor.id}`, 120, 60, "Too many searches. Wait a moment.");
    const q = (0, search_query_1.parseSearchQuery)(query.slice(0, 500));
    const empty = !q.all.length && !q.phrases.length && !q.any.length && !q.hashtags.length && !q.from.length && !q.to.length && !q.mentions.length && !q.filters.size && !q.since && !q.until;
    if (empty)
        return { entries: [], posts: [], nextCursor: null };
    const ws = s.ctx.workspace.id;
    const g = await (0, graph_1.loadViewerGraph)(s.tx, s.ctx);
    const handles = [...q.from, ...q.to, ...q.mentions];
    const users = handles.length
        ? await s.tx.select({ id: t.user.id, handleLower: t.user.handleLower }).from(t.user).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.user.workspaceId, ws), (0, drizzle_orm_1.inArray)(t.user.handleLower, handles)))
        : [];
    const where = postWhere(ws, q, new Map(users.map((u) => [u.handleLower, u.id])));
    if (tab === "image")
        where.push(withMediaKind(["IMAGE", "GIF"]));
    if (tab === "video")
        where.push(withMediaKind(["VIDEO"]));
    const found = await s.tx.query.post.findMany({
        where: (0, drizzle_orm_1.and)(...where),
        with: { author: graph_1.userCard },
        orderBy: [(0, drizzle_orm_1.desc)(t.post.createdAt), (0, drizzle_orm_1.desc)(t.post.id)],
        limit: 500,
    });
    const ids = found.map((p) => p.id);
    const counts = async (table) => new Map((await s.tx.select({ k: table.postId, n: (0, drizzle_orm_1.count)() }).from(table).where((0, serialize_1.inIds)(table.postId, ids)).groupBy(table.postId)).map((r) => [r.k, Number(r.n)]));
    const L = await counts(t.like);
    const R = await counts(t.repost);
    const Rp = new Map((await s.tx.select({ k: t.post.replyToId, n: (0, drizzle_orm_1.count)() }).from(t.post).where((0, serialize_1.inIds)(t.post.replyToId, ids)).groupBy(t.post.replyToId)).map((r) => [r.k, Number(r.n)]));
    const rows = found.map((p) => ({ ...p, likes: L.get(p.id) ?? 0, reposts: R.get(p.id) ?? 0, replies: Rp.get(p.id) ?? 0 }));
    const [prefs] = await s.tx.select().from(t.preferences).where((0, drizzle_orm_1.eq)(t.preferences.userId, s.ctx.actor.id)).limit(1);
    // Search respects visibility; muted accounts (and blocked) are excluded. Muted words apply to Home only.
    let visible = rows.filter((p) => (0, policy_1.postAccess)(g, p) === "ok" && !(p.authorId !== g.id && g.muting.has(p.authorId)));
    if (prefs?.searchHideSensitive)
        visible = visible.filter((p) => !p.sensitive);
    visible = visible.filter((p) => p.likes >= q.minFaves && p.replies >= q.minReplies && p.reposts >= q.minReposts);
    if (tab === "top") {
        const now = Date.now();
        const score = (p) => (p.likes + 2 * p.reposts + p.replies + 1) * Math.pow(0.5, (now - p.createdAt.getTime()) / (72 * 3600_000));
        visible.sort((a, b) => score(b) - score(a) || b.createdAt.getTime() - a.createdAt.getTime());
    }
    const offset = cursor ? parseInt(cursor, 10) || 0 : 0;
    const page = visible.slice(offset, offset + PAGE);
    const map = await (0, serialize_1.serializePosts)(s.tx, s.ctx, g, page.map((p) => p.id));
    const posts = page.map((p) => map.get(p.id)).filter(serialize_1.isPost);
    return {
        entries: posts.map((p) => ({ key: `s:${p.id}`, postId: p.id, sortAt: p.createdAt })),
        posts,
        nextCursor: offset + PAGE < visible.length ? String(offset + PAGE) : null,
    };
}
async function searchPeople(s, query, cursor) {
    const ws = s.ctx.workspace.id;
    const g = await (0, graph_1.loadViewerGraph)(s.tx, s.ctx);
    const term = query.trim().replace(/^@/, "").toLowerCase();
    if (!term)
        return { items: [], nextCursor: null };
    const offset = cursor ? parseInt(cursor, 10) || 0 : 0;
    const like = `%${(0, messages_1.likeEscape)(term)}%`;
    const rows = await s.tx.query.user.findMany({
        where: (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.user.workspaceId, ws), (0, drizzle_orm_1.eq)(t.user.suspended, false), (0, drizzle_orm_1.or)((0, drizzle_orm_1.sql) `${t.user.handleLower} LIKE ${like}`, (0, drizzle_orm_1.ilike)(t.user.displayName, like), (0, drizzle_orm_1.ilike)(t.user.bio, like))),
        columns: { ...graph_1.userColumns, bio: true },
        with: graph_1.userWith,
        limit: 200,
    });
    const visible = rows
        .filter((u) => !g.blockedBy.has(u.id) && !g.muting.has(u.id))
        .sort((a, b) => Number(b.handle.toLowerCase().startsWith(term)) - Number(a.handle.toLowerCase().startsWith(term)) ||
        Number(g.following.has(b.id)) - Number(g.following.has(a.id)) ||
        a.handle.localeCompare(b.handle));
    const page = visible.slice(offset, offset + 30);
    const rel = await (0, graph_1.relationshipsFor)(s.tx, s.ctx, g, page.map((u) => u.id));
    return {
        items: page.map((u) => ({ user: (0, graph_1.toUserDTO)(u), bio: u.bio, relationship: rel.get(u.id), isSelf: u.id === g.id })),
        nextCursor: offset + 30 < visible.length ? String(offset + 30) : null,
    };
}
/** Typeahead: people, hashtags, topics and institutions matching a prefix. */
async function typeahead(s, query) {
    const ws = s.ctx.workspace.id;
    const term = query.trim().toLowerCase();
    if (!term)
        return { users: [], hashtags: [], topics: [], institutions: [] };
    const g = await (0, graph_1.loadViewerGraph)(s.tx, s.ctx);
    const bare = term.replace(/^[@#]/, "");
    // The old API took the first few matches in no particular order; these are ordered by name.
    const users = term.startsWith("#")
        ? []
        : await s.tx.query.user.findMany({
            where: (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.user.workspaceId, ws), (0, drizzle_orm_1.eq)(t.user.suspended, false), (0, drizzle_orm_1.or)((0, drizzle_orm_1.sql) `${t.user.handleLower} LIKE ${`${(0, messages_1.likeEscape)(bare)}%`}`, (0, drizzle_orm_1.ilike)(t.user.displayName, `%${(0, messages_1.likeEscape)(bare)}%`))),
            ...graph_1.userCard,
            orderBy: [(0, drizzle_orm_1.asc)(t.user.handleLower)],
            limit: 8,
        });
    const tagRows = (await s.tx.execute((0, drizzle_orm_1.sql) `
      SELECT tag, COUNT(*) AS n FROM (SELECT unnest("hashtags") AS tag FROM ${t.post} WHERE "workspaceId" = ${ws} AND "deletedAt" IS NULL) t
      WHERE tag LIKE ${bare.replace(/[%_\\]/g, "") + "%"} GROUP BY tag ORDER BY n DESC, tag ASC LIMIT 5`)).rows;
    const topics = await s.tx.select().from(t.topic).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.topic.workspaceId, ws), (0, drizzle_orm_1.ilike)(t.topic.name, `%${(0, messages_1.likeEscape)(bare)}%`))).orderBy((0, drizzle_orm_1.asc)(t.topic.name)).limit(3);
    const institutions = term.startsWith("#") || term.startsWith("@")
        ? []
        : await s.tx
            .select({ slug: t.institution.slug, name: t.institution.name, city: t.institution.city })
            .from(t.institution)
            .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.institution.workspaceId, ws), (0, drizzle_orm_1.eq)(t.institution.status, "VERIFIED"), (0, drizzle_orm_1.sql) `${t.institution.nameLower} LIKE ${`%${(0, messages_1.likeEscape)(bare)}%`}`))
            .orderBy((0, drizzle_orm_1.asc)(t.institution.nameLower))
            .limit(3);
    return {
        users: users.filter((u) => !g.blockedBy.has(u.id)).slice(0, 5).map(graph_1.toUserDTO),
        hashtags: tagRows.map((r) => ({ tag: r.tag, count: Number(r.n) })),
        topics: topics.map((tp) => ({ slug: tp.slug, name: tp.name })),
        institutions,
    };
}
async function recordRecentSearch(s, query) {
    const q = query.trim().slice(0, 200);
    if (!q)
        return;
    await s.tx
        .insert(t.recentSearch)
        .values({ id: (0, posts_1.rid)(), workspaceId: s.ctx.workspace.id, userId: s.ctx.actor.id, query: q })
        .onConflictDoUpdate({ target: [t.recentSearch.userId, t.recentSearch.query], set: { createdAt: new Date() } });
    const extra = await s.tx.select({ id: t.recentSearch.id }).from(t.recentSearch).where((0, drizzle_orm_1.eq)(t.recentSearch.userId, s.ctx.actor.id)).orderBy((0, drizzle_orm_1.desc)(t.recentSearch.createdAt)).offset(10);
    if (extra.length)
        await s.tx.delete(t.recentSearch).where((0, drizzle_orm_1.inArray)(t.recentSearch.id, extra.map((e) => e.id)));
}
async function searchHistory(s) {
    const recent = await s.tx
        .select()
        .from(t.recentSearch)
        .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.recentSearch.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.eq)(t.recentSearch.userId, s.ctx.actor.id)))
        .orderBy((0, drizzle_orm_1.desc)(t.recentSearch.createdAt))
        .limit(10);
    const saved = await s.tx
        .select()
        .from(t.savedSearch)
        .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.savedSearch.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.eq)(t.savedSearch.userId, s.ctx.actor.id)))
        .orderBy((0, drizzle_orm_1.desc)(t.savedSearch.createdAt));
    return { recent: recent.map((r) => ({ id: r.id, query: r.query })), saved: saved.map((x) => ({ id: x.id, query: x.query })) };
}
async function clearRecentSearches(s, id) {
    await s.tx
        .delete(t.recentSearch)
        .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.recentSearch.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.eq)(t.recentSearch.userId, s.ctx.actor.id), id ? (0, drizzle_orm_1.eq)(t.recentSearch.id, id) : undefined));
    return searchHistory(s);
}
async function saveSearch(s, query, on) {
    const q = query.trim().slice(0, 200);
    if (!q)
        throw (0, api_error_1.invalid)("Nothing to save.");
    if (on) {
        const [{ n }] = (await s.tx.select({ n: (0, drizzle_orm_1.count)() }).from(t.savedSearch).where((0, drizzle_orm_1.eq)(t.savedSearch.userId, s.ctx.actor.id)));
        if (Number(n) >= 25)
            throw (0, api_error_1.invalid)("You can save up to 25 searches.");
        await s.tx.insert(t.savedSearch).values({ id: (0, posts_1.rid)(), workspaceId: s.ctx.workspace.id, userId: s.ctx.actor.id, query: q }).onConflictDoNothing();
    }
    else {
        await s.tx.delete(t.savedSearch).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.savedSearch.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.eq)(t.savedSearch.userId, s.ctx.actor.id), (0, drizzle_orm_1.eq)(t.savedSearch.query, q)));
    }
    return searchHistory(s);
}
/**
 * What's buzzing: hashtags counted from real posts of the last 7 days, used by at least two people.
 * Without such posts the list is empty, and the apps hide the box.
 *
 * Nothing is made up. The old site added a "curated" list of invented topics ("Science fair ·
 * Registration closes Friday", 0 posts); this server had a copy until 23 December 2026. Only those
 * had a subject, so the subject lists older apps still ask for ("Learning", "Sports"…) are empty.
 */
async function trends(s, category) {
    if (category && category !== "for-you" && category !== "trending")
        return [];
    const ws = s.ctx.workspace.id;
    // The database counts the 7 days itself, in UTC as posts are stored: a Date sent from here would
    // be read in the server's own time zone.
    const rows = (await s.tx.execute((0, drizzle_orm_1.sql) `
      SELECT tag, COUNT(*) AS posts, COUNT(DISTINCT "authorId") AS authors FROM (
        SELECT unnest(p."hashtags") AS tag, p."authorId" FROM ${t.post} p JOIN ${t.user} u ON u."id" = p."authorId"
        WHERE p."workspaceId" = ${ws} AND p."deletedAt" IS NULL AND p."createdAt" >= timezone('UTC', now()) - interval '7 days' AND u."isProtected" = false AND u."suspended" = false
      ) t GROUP BY tag HAVING COUNT(DISTINCT "authorId") >= 2 ORDER BY posts DESC, tag ASC LIMIT 10`)).rows;
    return rows.map((r) => ({
        key: `m:${r.tag}`,
        label: `#${r.tag}`,
        query: `#${r.tag}`,
        category: "Buzzing on iSchoolie",
        source: "measured",
        postCount: Number(r.posts),
        context: null,
    }));
}
//# sourceMappingURL=search.js.map