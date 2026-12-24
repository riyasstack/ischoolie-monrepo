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
exports.mediaColumns = void 0;
exports.inIds = inIds;
exports.firstLink = firstLink;
exports.toMediaDTO = toMediaDTO;
exports.postWith = postWith;
exports.serializePosts = serializePosts;
exports.isPost = isPost;
exports.visiblePosts = visiblePosts;
/**
 * Batch post serialization: every surface turns post ids into PostDTOs here, so counts, viewer
 * state, visibility and reply eligibility are identical everywhere. Ported from
 * web/src/server/services/serialize.ts.
 */
const drizzle_orm_1 = require("drizzle-orm");
const t = __importStar(require("../db/schema"));
const text_1 = require("@ischoolie/shared/text");
const policy_1 = require("./policy");
const graph_1 = require("./graph");
/** `col IN (…)`, or false for an empty list (as Prisma's `in: []`). */
function inIds(col, ids) {
    return ids.length ? (0, drizzle_orm_1.inArray)(col, ids) : (0, drizzle_orm_1.sql) `false`;
}
/** The first link in a post (for link cards). */
function firstLink(text) {
    const e = (0, text_1.extractEntities)(text).find((x) => x.type === "url");
    return e && e.type === "url" ? e.href : null;
}
function toMediaDTO(m) {
    return {
        id: m.id,
        kind: m.kind,
        url: (0, graph_1.mediaUrl)(m.id),
        thumbUrl: m.thumbKey ? (0, graph_1.mediaUrl)(m.id, "thumb") : null,
        width: m.width,
        height: m.height,
        alt: m.alt,
        status: m.status,
        mime: m.mime,
    };
}
exports.mediaColumns = { id: true, kind: true, mime: true, width: true, height: true, alt: true, status: true, thumbKey: true };
/** What a PostDTO needs from a post row (the old `postInclude`). */
function postWith() {
    return {
        author: graph_1.userCard,
        media: { orderBy: [(0, drizzle_orm_1.asc)(t.postMedia.position)], with: { media: { columns: exports.mediaColumns } } },
        poll: { with: { options: { orderBy: [(0, drizzle_orm_1.asc)(t.pollOption.position)] } } },
        mentions: { columns: { userId: true }, with: { user: { columns: { handle: true } } } },
        replyTo: { columns: { id: true }, with: { author: { columns: { handle: true } } } },
        hiddenReply: { columns: { postId: true } },
    };
}
/** Counts per key: SELECT key, count(*) … GROUP BY key. */
async function countBy(db, table, key, where) {
    const rows = await db.select({ k: key, n: (0, drizzle_orm_1.count)() }).from(table).where(where).groupBy(key);
    return new Map(rows.map((r) => [r.k, Number(r.n)]));
}
async function serializePosts(db, ctx, g, ids, opts = {}) {
    const ws = ctx.workspace.id;
    const unique = Array.from(new Set(ids.filter(Boolean)));
    const out = new Map();
    if (!unique.length)
        return out;
    const depth = opts.depth ?? 0;
    const rows = await db.query.post.findMany({ where: (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.post.workspaceId, ws), (0, drizzle_orm_1.inArray)(t.post.id, unique)), with: postWith() });
    const byId = new Map(rows.map((r) => [r.id, r]));
    const visible = rows.filter((r) => (0, policy_1.postAccess)(g, r) === "ok");
    const visIds = visible.map((r) => r.id);
    const rootIds = Array.from(new Set(visible.map((r) => r.conversationId ?? r.id)));
    const quotedIds = depth === 0 ? Array.from(new Set(visible.map((r) => r.quotedPostId).filter((x) => !!x))) : [];
    const pollIds = visible.map((r) => r.poll?.id).filter((x) => !!x);
    const replyC = await countBy(db, t.post, t.post.replyToId, (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.post.workspaceId, ws), inIds(t.post.replyToId, visIds), (0, drizzle_orm_1.isNull)(t.post.deletedAt)));
    const repostC = await countBy(db, t.repost, t.repost.postId, (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.repost.workspaceId, ws), inIds(t.repost.postId, visIds)));
    const likeC = await countBy(db, t.like, t.like.postId, (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.like.workspaceId, ws), inIds(t.like.postId, visIds)));
    const quoteC = await countBy(db, t.post, t.post.quotedPostId, (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.post.workspaceId, ws), inIds(t.post.quotedPostId, visIds), (0, drizzle_orm_1.isNull)(t.post.deletedAt)));
    const pollC = await countBy(db, t.pollVote, t.pollVote.optionId, (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.pollVote.workspaceId, ws), inIds(t.pollVote.pollId, pollIds)));
    const myLikes = await db.select({ postId: t.like.postId }).from(t.like).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.like.workspaceId, ws), (0, drizzle_orm_1.eq)(t.like.userId, g.id), inIds(t.like.postId, visIds)));
    const myReposts = await db.select({ postId: t.repost.postId }).from(t.repost).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.repost.workspaceId, ws), (0, drizzle_orm_1.eq)(t.repost.userId, g.id), inIds(t.repost.postId, visIds)));
    const myBookmarks = await db.select({ postId: t.bookmark.postId }).from(t.bookmark).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.bookmark.workspaceId, ws), (0, drizzle_orm_1.eq)(t.bookmark.userId, g.id), inIds(t.bookmark.postId, visIds)));
    const myMutes = await db
        .select({ rootPostId: t.conversationMute.rootPostId })
        .from(t.conversationMute)
        .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.conversationMute.workspaceId, ws), (0, drizzle_orm_1.eq)(t.conversationMute.userId, g.id), inIds(t.conversationMute.rootPostId, rootIds)));
    const roots = rootIds.length
        ? await db.query.post.findMany({
            where: (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.post.workspaceId, ws), (0, drizzle_orm_1.inArray)(t.post.id, rootIds)),
            columns: { id: true, authorId: true, replyAudience: true },
            with: { author: graph_1.userCard, mentions: { columns: { userId: true } } },
        })
        : [];
    const myVotes = await db
        .select({ pollId: t.pollVote.pollId, optionId: t.pollVote.optionId })
        .from(t.pollVote)
        .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.pollVote.workspaceId, ws), (0, drizzle_orm_1.eq)(t.pollVote.userId, g.id), inIds(t.pollVote.pollId, pollIds)));
    const quotedMap = quotedIds.length ? await serializePosts(db, ctx, g, quotedIds, { depth: depth + 1 }) : new Map();
    const liked = new Set(myLikes.map((x) => x.postId));
    const reposted = new Set(myReposts.map((x) => x.postId));
    const bookmarked = new Set(myBookmarks.map((x) => x.postId));
    const mutedConv = new Set(myMutes.map((x) => x.rootPostId));
    const rootMap = new Map(roots.map((r) => [r.id, r]));
    const voteMap = new Map(myVotes.map((v) => [v.pollId, v.optionId]));
    // Root authors' following sets for FOLLOWING-audience eligibility.
    const followingRootAuthors = Array.from(new Set(roots.filter((r) => r.replyAudience === "FOLLOWING").map((r) => r.authorId)));
    const rootFollows = followingRootAuthors.length
        ? await db
            .select({ followerId: t.follow.followerId })
            .from(t.follow)
            .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.follow.workspaceId, ws), (0, drizzle_orm_1.inArray)(t.follow.followerId, followingRootAuthors), (0, drizzle_orm_1.eq)(t.follow.followeeId, g.id)))
        : [];
    const rootFollowsViewer = new Set(rootFollows.map((f) => f.followerId));
    // Link cards for posts with no media, poll or quote.
    const linkOf = new Map();
    for (const r of visible) {
        if (r.media.length || r.poll || r.quotedPostId)
            continue;
        const l = firstLink(r.text);
        if (l)
            linkOf.set(r.id, l);
    }
    const previews = linkOf.size
        ? await db
            .select()
            .from(t.linkPreview)
            .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.linkPreview.workspaceId, ws), (0, drizzle_orm_1.inArray)(t.linkPreview.url, Array.from(new Set(linkOf.values()))), (0, drizzle_orm_1.eq)(t.linkPreview.status, "ok")))
        : [];
    const previewByUrl = new Map(previews.map((p) => [p.url, p]));
    const now = Date.now();
    for (const id of unique) {
        const r = byId.get(id);
        if (!r) {
            out.set(id, { id, unavailable: "not_found" });
            continue;
        }
        const access = (0, policy_1.postAccess)(g, r);
        if (access !== "ok") {
            out.set(id, { id, unavailable: access, authorHandle: access === "deleted" ? undefined : r.author.handle });
            continue;
        }
        const rootId = r.conversationId ?? r.id;
        const root = rootMap.get(rootId);
        let eligibility = { ok: true, reason: null };
        if (root) {
            eligibility = (0, policy_1.replyEligibility)(g, {
                authorId: root.authorId,
                replyAudience: root.replyAudience,
                mentionIds: root.mentions.map((m) => m.userId),
                authorFollowing: root.replyAudience === "FOLLOWING" ? new Set(rootFollowsViewer.has(root.authorId) ? [g.id] : []) : undefined,
            }, root.author);
        }
        // Replies also require access to the direct parent author.
        if (eligibility.ok && (0, policy_1.postAccess)(g, r) !== "ok")
            eligibility = { ok: false, reason: "You can’t reply to this post." };
        let poll = null;
        if (r.poll) {
            const options = r.poll.options.map((o) => ({ id: o.id, label: o.label, votes: pollC.get(o.id) ?? 0 }));
            const closed = r.poll.endsAt.getTime() <= now;
            const myVote = voteMap.get(r.poll.id) ?? null;
            poll = {
                id: r.poll.id,
                options,
                totalVotes: options.reduce((a, o) => a + o.votes, 0),
                endsAt: r.poll.endsAt.toISOString(),
                closed,
                viewerVoteOptionId: myVote,
                canVote: !closed && !myVote && r.authorId !== g.id,
            };
        }
        const replyingTo = [];
        if (r.replyTo)
            replyingTo.push(r.replyTo.author.handle);
        for (const m of r.mentions)
            if (!replyingTo.includes(m.user.handle) && r.replyToId && r.text.trimStart().startsWith(`@${m.user.handle}`))
                replyingTo.push(m.user.handle);
        const rootAuthorIsViewer = root?.authorId === g.id;
        const preview = previewByUrl.get(linkOf.get(r.id) ?? "");
        const dto = {
            id: r.id,
            author: (0, graph_1.toUserDTO)(r.author),
            text: r.text,
            createdAt: r.createdAt.toISOString(),
            lang: r.lang,
            sensitive: r.sensitive,
            replyToId: r.replyToId,
            replyingTo,
            conversationId: rootId,
            media: r.media.map((pm) => toMediaDTO(pm.media)),
            poll,
            quoted: r.quotedPostId ? (depth === 0 ? (quotedMap.get(r.quotedPostId) ?? { id: r.quotedPostId, unavailable: "not_found" }) : { id: r.quotedPostId, unavailable: "not_found" }) : null,
            card: preview
                ? { url: preview.url, finalUrl: preview.finalUrl ?? preview.url, title: preview.title, description: preview.description, siteName: preview.siteName, imageUrl: (0, graph_1.mediaUrl)(preview.imageMediaId) }
                : null,
            counts: {
                replies: replyC.get(r.id) ?? 0,
                reposts: repostC.get(r.id) ?? 0,
                quotes: quoteC.get(r.id) ?? 0,
                likes: likeC.get(r.id) ?? 0,
            },
            viewer: {
                liked: liked.has(r.id),
                reposted: reposted.has(r.id),
                bookmarked: bookmarked.has(r.id),
                isAuthor: r.authorId === g.id,
                canReply: eligibility.ok,
                replyRestriction: eligibility.reason,
                conversationMuted: mutedConv.has(rootId),
                canHide: !!r.replyToId && rootAuthorIsViewer && r.authorId !== g.id,
                authorMuted: g.muting.has(r.authorId),
                authorFollowed: g.following.has(r.authorId),
            },
            replyAudience: r.replyAudience,
            pinned: false,
            hidden: !!r.hiddenReply,
        };
        out.set(id, dto);
    }
    // Pinned flags (author.pinnedPostId) in one query.
    const authorIds = Array.from(new Set(visible.map((r) => r.authorId)));
    if (authorIds.length) {
        const pins = await db
            .select({ pinnedPostId: t.user.pinnedPostId })
            .from(t.user)
            .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.user.workspaceId, ws), (0, drizzle_orm_1.inArray)(t.user.id, authorIds), (0, drizzle_orm_1.isNotNull)(t.user.pinnedPostId)));
        for (const p of pins) {
            const d = p.pinnedPostId ? out.get(p.pinnedPostId) : undefined;
            if (d && "author" in d)
                d.pinned = true;
        }
    }
    return out;
}
function isPost(x) {
    return !!x && !("unavailable" in x);
}
/** Serialize and return only visible PostDTOs, in input order. */
async function visiblePosts(db, ctx, g, ids) {
    const map = await serializePosts(db, ctx, g, ids);
    return ids.map((id) => map.get(id)).filter(isPost);
}
//# sourceMappingURL=serialize.js.map