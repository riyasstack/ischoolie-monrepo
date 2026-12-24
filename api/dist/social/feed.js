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
exports.feedTimeline = feedTimeline;
/**
 * The feed: one automatic list, the same on the website and in the Android app. It replaced the
 * "For you | Latest" choice on 22 December 2026.
 *
 * Newest first, with what's worth a student's time lifted above casual chatter:
 *   candidates = Home's (timelines.ts homeCandidates): posts by you and the people you follow,
 *                replies among them, their reposts, public posts matching the interests you
 *                follow and public posts liked by 2+ people you follow
 *              + public posts by anyone else in the network that are worth seeing or extraordinary
 *              all from the last 14 days
 *   worth seeing   important (notices, deadlines, results), the future (exams, admissions,
 *                  careers) or learning (feed-value.ts), or written by a verified institution or
 *                  its staff
 *   extraordinary  a real achievement (won a prize, selected for, medal…), or far more likes,
 *                  reposts and replies than the posts around it
 *   yours          about a subject or goal you chose in the welcome step (accounts/education.ts):
 *                  worth seeing for you (as learning, unless it's already more), and lifted again
 *   score = recency (half-life 18 h) × (1 + 0.25·ln(1 + likes + 2·reposts + replies))
 *         × source × worth (×1.8 important or future, ×1.6 learning) × extraordinary (×1.6)
 *         × yours (×1.5) × teen
 *   teen = 0.35 for a casual post (neither worth seeing nor extraordinary) by someone under 18, so
 *          it sinks without disappearing; otherwise 1, and always 1 for your own posts.
 * Your subjects and goals are read only for your own Feed: nobody else's Feed uses them.
 * Visitors who aren't signed in get the same ranking over everyone's public posts.
 * Engagement is counted as of the first page's `asOf`, so paging is stable while new posts arrive.
 * It honours visibility, blocks, mutes and muted words like every timeline.
 */
const drizzle_orm_1 = require("drizzle-orm");
const t = __importStar(require("../db/schema"));
const api_error_1 = require("../common/api-error");
const policy_1 = require("./policy");
const graph_1 = require("./graph");
const serialize_1 = require("./serialize");
const timelines_1 = require("./timelines");
const feed_value_1 = require("./feed-value");
const education_1 = require("../accounts/education");
const WINDOW_DAYS = 14;
const HALF_LIFE_H = 18;
/** Posts from outside the people you follow, by anyone in the network. */
const NETWORK_SOURCE = 0.5;
const NETWORK_TAKE = 400;
const WORTH = { important: 1.8, future: 1.8, learning: 1.6 };
const EXTRAORDINARY = 1.6;
/** Extraordinary engagement: at least this much, and in the top tenth of the candidates. */
const EXTRAORDINARY_MIN_ENGAGEMENT = 8;
const CASUAL_TEEN = 0.35;
/** About a subject or goal you chose. */
const YOURS = 1.5;
/** Under 18? Verified institution or its staff? Yes/no only (drizzle/0007_feed_signals.sql). */
async function authorSignals(s, authorIds) {
    if (!authorIds.length)
        return new Map();
    const res = await s.tx.execute((0, drizzle_orm_1.sql) `SELECT "userId", "under18", "educator" FROM rls.feed_author_signals(ARRAY[${drizzle_orm_1.sql.join(authorIds.map((id) => (0, drizzle_orm_1.sql) `${id}`), (0, drizzle_orm_1.sql) `, `)}]::text[])`);
    const rows = res.rows;
    return new Map(rows.map((r) => [r.userId, { under18: r.under18, educator: r.educator }]));
}
async function feedTimeline(s, cursorStr) {
    const ws = s.ctx.workspace.id;
    const member = !!s.ctx.member;
    const g = await (0, graph_1.loadViewerGraph)(s.tx, s.ctx);
    const cur = (0, timelines_1.decode)(cursorStr);
    const asOf = cur ? new Date(cur.asOf) : new Date();
    const offset = cur?.o ?? 0;
    if (Number.isNaN(asOf.getTime()) || !Number.isInteger(offset) || offset < 0)
        throw new api_error_1.ApiError("VALIDATION", "Invalid cursor.");
    const since = new Date(asOf.getTime() - WINDOW_DAYS * 86400_000);
    const { cands, source } = member ? await (0, timelines_1.homeCandidates)(s, g, asOf) : { cands: [], source: new Map() };
    // Everyone else's recent public posts (replies stay in their conversations).
    const known = member ? [g.id, ...g.following] : [];
    const pool = await s.tx.query.post.findMany({
        where: (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.post.workspaceId, ws), (0, drizzle_orm_1.isNull)(t.post.deletedAt), (0, drizzle_orm_1.isNull)(t.post.replyToId), (0, drizzle_orm_1.gte)(t.post.createdAt, since), (0, drizzle_orm_1.lte)(t.post.createdAt, asOf), known.length ? (0, drizzle_orm_1.sql) `${t.post.authorId} NOT IN (${drizzle_orm_1.sql.join(known.map((a) => (0, drizzle_orm_1.sql) `${a}`), (0, drizzle_orm_1.sql) `, `)})` : undefined),
        orderBy: [(0, drizzle_orm_1.desc)(t.post.createdAt), (0, drizzle_orm_1.desc)(t.post.id)],
        limit: NETWORK_TAKE,
        with: timelines_1.withAuthor,
    });
    const network = [];
    for (const p of pool) {
        if ((0, policy_1.postAccess)(g, p) !== "ok" || (0, policy_1.filteredFromFeeds)(g, p))
            continue;
        const key = `n:${p.id}`;
        network.push({ key, postId: p.id, at: p.createdAt });
        source.set(key, member ? NETWORK_SOURCE : 1);
    }
    const ids = Array.from(new Set([...cands, ...network].map((c) => c.postId)));
    const meta = await s.tx
        .select({ id: t.post.id, authorId: t.post.authorId, textLower: t.post.textLower, hashtags: t.post.hashtags })
        .from(t.post)
        .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.post.workspaceId, ws), (0, serialize_1.inIds)(t.post.id, ids)));
    const interests = await s.tx.select({ category: t.topic.category, keywords: t.topic.keywords }).from(t.topic).where((0, drizzle_orm_1.eq)(t.topic.workspaceId, ws));
    const E = await (0, timelines_1.engagementAsOf)(s, ids, asOf);
    const posts = new Map(meta.map((p) => [p.id, p]));
    const signals = await authorSignals(s, Array.from(new Set(meta.map((p) => p.authorId))));
    const classify = (0, feed_value_1.feedClassifier)(interests.filter((i) => feed_value_1.LEARNING_CATEGORIES.includes(i.category.toLowerCase())).flatMap((i) => i.keywords ?? []));
    const aboutYours = (0, feed_value_1.personalMatcher)((0, feed_value_1.personalWords)(await (0, education_1.feedWords)(s)));
    const sorted = ids.map((id) => E.get(id) ?? 0).sort((a, b) => a - b);
    const bar = Math.max(EXTRAORDINARY_MIN_ENGAGEMENT, sorted[Math.floor(0.9 * (sorted.length - 1))] ?? 0);
    const worth = new Map();
    const extraordinary = new Set();
    const yours = new Set();
    for (const id of ids) {
        const p = posts.get(id);
        if (!p)
            continue;
        const mine = aboutYours(p.textLower, p.hashtags);
        if (mine)
            yours.add(id);
        worth.set(id, classify.value(p.textLower, p.hashtags) ?? (signals.get(p.authorId)?.educator || mine ? "learning" : null));
        if ((E.get(id) ?? 0) >= bar || classify.achievement(p.textLower, p.hashtags))
            extraordinary.add(id);
    }
    // Strangers' casual posts stay out of members' feeds: only what's worth seeing comes in.
    const all = [...cands, ...(member ? network.filter((c) => worth.get(c.postId) || extraordinary.has(c.postId)) : network)];
    const score = (c) => {
        const p = posts.get(c.postId);
        const ageH = Math.max(0, (asOf.getTime() - c.at.getTime()) / 3600_000);
        const value = worth.get(c.postId);
        const special = extraordinary.has(c.postId);
        const casualTeen = !!p && p.authorId !== g.id && !value && !special && !!signals.get(p.authorId)?.under18;
        return (Math.pow(0.5, ageH / HALF_LIFE_H) *
            (1 + 0.25 * Math.log1p(E.get(c.postId) ?? 0)) *
            (source.get(c.key) ?? 1) *
            (value ? WORTH[value] : 1) *
            (special ? EXTRAORDINARY : 1) *
            (yours.has(c.postId) ? YOURS : 1) *
            (casualTeen ? CASUAL_TEEN : 1));
    };
    const ranked = all
        .map((c) => ({ c, s: score(c) }))
        .sort((a, b) => b.s - a.s || (a.c.key < b.c.key ? -1 : 1))
        .map((x) => x.c);
    const seen = new Set();
    const deduped = ranked.filter((c) => (seen.has(c.postId) ? false : (seen.add(c.postId), true)));
    const page = deduped.slice(offset, offset + timelines_1.PAGE);
    const next = offset + timelines_1.PAGE < deduped.length ? (0, timelines_1.encode)({ asOf: asOf.toISOString(), o: offset + timelines_1.PAGE }) : null;
    const res = await (0, timelines_1.materialize)(s, g, page, next, { parents: true });
    res.note = "Newest first. Learning, exams, careers and important notices are lifted; so are extraordinary posts.";
    return res;
}
//# sourceMappingURL=feed.js.map