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
exports.repostedBy = exports.likedBy = exports.rid = void 0;
exports.requestPreview = requestPreview;
exports.publishThread = publishThread;
exports.createPost = createPost;
exports.setLike = setLike;
exports.setRepost = setRepost;
exports.setBookmark = setBookmark;
exports.clearBookmarks = clearBookmarks;
exports.setPinned = setPinned;
exports.deletePost = deletePost;
exports.setHiddenReply = setHiddenReply;
exports.setConversationMute = setConversationMute;
exports.vote = vote;
exports.getPost = getPost;
exports.postDetail = postDetail;
exports.quotesOf = quotesOf;
exports.postActivity = postActivity;
/**
 * Posts: publishing (posts, threads, replies, quotes, polls), likes, reposts, bookmarks, pins,
 * hidden replies, muted conversations, votes, the post page and engagement lists. Ported from
 * web/src/server/services/posts.ts; same rules and answers.
 */
const drizzle_orm_1 = require("drizzle-orm");
const t = __importStar(require("../db/schema"));
const api_error_1 = require("../common/api-error");
const text_1 = require("@ischoolie/shared/text");
const policy_1 = require("./policy");
const graph_1 = require("./graph");
const serialize_1 = require("./serialize");
const notifications_1 = require("./notifications");
const messages_1 = require("./messages");
const rid = () => crypto.randomUUID().replace(/-/g, "");
exports.rid = rid;
async function one(db, ctx, g, id) {
    const map = await (0, serialize_1.serializePosts)(db, ctx, g, [id]);
    const p = map.get(id);
    if (!(0, serialize_1.isPost)(p))
        throw (0, api_error_1.notFound)("That post");
    return p;
}
async function loadVisiblePost(db, ctx, g, id) {
    const post = await db.query.post.findFirst({ where: (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.post.workspaceId, ctx.workspace.id), (0, drizzle_orm_1.eq)(t.post.id, id)), with: { author: graph_1.userCard } });
    if (!post)
        throw (0, api_error_1.notFound)("That post");
    const access = (0, policy_1.postAccess)(g, post);
    if (access === "deleted")
        throw new api_error_1.ApiError("GONE", "This post was deleted.");
    if (access !== "ok")
        throw new api_error_1.ApiError(access === "protected" ? "PROTECTED" : "BLOCKED", "You can’t interact with this post.");
    return post;
}
/** Records a pending link card and queues the fetch for the worker (once per workspace + URL). */
async function requestPreview(db, workspaceId, url, requestedBy) {
    await db.insert(t.linkPreview).values({ id: (0, exports.rid)(), workspaceId, url }).onConflictDoNothing();
    const key = `preview:${workspaceId}:${Buffer.from(url).toString("base64url").slice(0, 180)}`;
    await db.insert(t.job).values({ id: (0, exports.rid)(), type: "link_preview", uniqueKey: key, runAt: new Date(), payload: { workspaceId, url, requestedBy } }).onConflictDoNothing();
}
/** Validates and creates a post or thread inside `tx`. Returns created ids in order. */
async function publishThread(tx, ctx, payload, opts) {
    const ws = ctx.workspace.id;
    const me = ctx.actor.id;
    if (opts.clientKey) {
        const [existing] = await tx.select({ id: t.post.id }).from(t.post).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.post.authorId, me), (0, drizzle_orm_1.eq)(t.post.clientKey, opts.clientKey))).limit(1);
        if (existing) {
            const rest = await tx
                .select({ id: t.post.id })
                .from(t.post)
                .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.post.authorId, me), (0, drizzle_orm_1.like)(t.post.clientKey, `${opts.clientKey.replace(/[\\%_]/g, (c) => `\\${c}`)}:%`)))
                .orderBy((0, drizzle_orm_1.asc)(t.post.createdAt));
            return [existing.id, ...rest.map((r) => r.id)];
        }
    }
    const g = await (0, graph_1.loadViewerGraph)(tx, ctx);
    const [actor] = await tx.select({ suspended: t.user.suspended, isProtected: t.user.isProtected }).from(t.user).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.user.workspaceId, ws), (0, drizzle_orm_1.eq)(t.user.id, me))).limit(1);
    if (!actor || actor.suspended)
        throw (0, api_error_1.forbidden)("This account can’t post.");
    // Reply target & eligibility.
    let parent = null;
    if (payload.replyToId) {
        const p = await tx.query.post.findFirst({ where: (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.post.workspaceId, ws), (0, drizzle_orm_1.eq)(t.post.id, payload.replyToId)), with: { author: graph_1.userCard } });
        if (!p)
            throw (0, api_error_1.notFound)("The post you’re replying to");
        const access = (0, policy_1.postAccess)(g, p);
        if (access !== "ok")
            throw new api_error_1.ApiError(access === "deleted" ? "GONE" : "FORBIDDEN", access === "deleted" ? "The post you’re replying to was deleted." : "You can’t reply to this post.");
        const rootId = p.conversationId ?? p.id;
        const root = await tx.query.post.findFirst({ where: (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.post.workspaceId, ws), (0, drizzle_orm_1.eq)(t.post.id, rootId)), with: { author: graph_1.userCard, mentions: { columns: { userId: true } } } });
        if (root) {
            const [rootFollowsMe] = await tx.select({ x: t.follow.followerId }).from(t.follow).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.follow.followerId, root.authorId), (0, drizzle_orm_1.eq)(t.follow.followeeId, me))).limit(1);
            const elig = (0, policy_1.replyEligibility)(g, { authorId: root.authorId, replyAudience: root.replyAudience, mentionIds: root.mentions.map((m) => m.userId), authorFollowing: new Set(rootFollowsMe ? [me] : []) }, root.author);
            if (!elig.ok)
                throw (0, api_error_1.forbidden)(elig.reason ?? "You can’t reply to this conversation.");
        }
        parent = { id: p.id, conversationId: rootId };
    }
    // Quote target.
    if (payload.quotedPostId) {
        const q = await tx.query.post.findFirst({ where: (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.post.workspaceId, ws), (0, drizzle_orm_1.eq)(t.post.id, payload.quotedPostId)), with: { author: graph_1.userCard } });
        if (!q)
            throw (0, api_error_1.notFound)("The quoted post");
        const access = (0, policy_1.postAccess)(g, q);
        if (access !== "ok")
            throw (0, api_error_1.forbidden)(access === "deleted" ? "The quoted post was deleted." : "You can’t quote this post.");
    }
    // Media ownership, state and combination rules.
    const allMedia = payload.items.flatMap((i) => i.mediaIds);
    if (new Set(allMedia).size !== allMedia.length)
        throw (0, api_error_1.invalid)("An attachment can only be used once.");
    const assets = allMedia.length
        ? await tx.query.mediaAsset.findMany({
            where: (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.mediaAsset.workspaceId, ws), (0, drizzle_orm_1.inArray)(t.mediaAsset.id, allMedia)),
            with: { postLinks: { columns: { postId: true } }, messageLinks: { columns: { messageId: true } } },
        })
        : [];
    const assetById = new Map(assets.map((a) => [a.id, a]));
    for (const item of payload.items) {
        const kinds = item.mediaIds.map((mid) => {
            const a = assetById.get(mid);
            if (!a || a.ownerId !== me)
                throw (0, api_error_1.invalid)("One of your attachments is no longer available. Remove it and try again.");
            if (a.scope !== "POST")
                throw (0, api_error_1.invalid)("That file can’t be attached to a post.");
            if (a.status !== "READY")
                throw (0, api_error_1.invalid)(a.status === "FAILED" ? "An attachment failed to upload. Remove it and try again." : "An attachment is still processing.");
            if (a.postLinks.length || a.messageLinks.length)
                throw (0, api_error_1.invalid)("That attachment is already in use.");
            return a.kind;
        });
        const nonImage = kinds.filter((k) => k !== "IMAGE").length;
        if (nonImage > 0 && kinds.length > 1)
            throw (0, api_error_1.invalid)("You can add up to 4 photos, or 1 GIF, or 1 video per post.");
        if (kinds.length > 4)
            throw (0, api_error_1.invalid)("You can add up to 4 photos per post.");
    }
    // Resolve mentions to accounts in this workspace.
    const handles = Array.from(new Set(payload.items.flatMap((i) => (0, text_1.extractMentions)(i.text))));
    const mentioned = handles.length
        ? await tx.select({ id: t.user.id, handleLower: t.user.handleLower }).from(t.user).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.user.workspaceId, ws), (0, drizzle_orm_1.inArray)(t.user.handleLower, handles)))
        : [];
    const mentionId = new Map(mentioned.map((m) => [m.handleLower, m.id]));
    const created = [];
    const base = Date.now();
    let prevId = parent?.id ?? null;
    let conversationId = parent?.conversationId ?? null;
    for (const [i, item] of payload.items.entries()) {
        const pid = (0, exports.rid)();
        const isFirst = i === 0;
        await tx.insert(t.post).values({
            id: pid,
            workspaceId: ws,
            authorId: me,
            text: item.text,
            textLower: item.text.toLowerCase(),
            hashtags: (0, text_1.extractHashtags)(item.text),
            replyToId: prevId,
            conversationId: prevId ? conversationId : null,
            quotedPostId: isFirst ? payload.quotedPostId : null,
            replyAudience: payload.replyAudience,
            clientKey: opts.clientKey ? (isFirst ? opts.clientKey : `${opts.clientKey}:${i}`) : null,
            publicationKey: opts.publicationKey ? `${opts.publicationKey}:${i}` : null,
            createdAt: new Date(base + i),
        });
        const ids = Array.from(new Set((0, text_1.extractMentions)(item.text).map((h) => mentionId.get(h)).filter((x) => !!x && x !== me)));
        if (ids.length)
            await tx.insert(t.mention).values(ids.map((userId) => ({ workspaceId: ws, postId: pid, userId }))).onConflictDoNothing();
        if (item.mediaIds.length)
            await tx.insert(t.postMedia).values(item.mediaIds.map((mediaId, position) => ({ workspaceId: ws, postId: pid, mediaId, position })));
        if (item.poll) {
            const pollId = (0, exports.rid)();
            await tx.insert(t.poll).values({ id: pollId, workspaceId: ws, postId: pid, endsAt: new Date(base + item.poll.durationMinutes * 60_000) });
            await tx.insert(t.pollOption).values(item.poll.choices.map((label, position) => ({ id: (0, exports.rid)(), workspaceId: ws, pollId, position, label })));
        }
        // Link card for the first URL when nothing else is attached (fetched later by the worker).
        const link = !item.mediaIds.length && !item.poll && !(isFirst && payload.quotedPostId) ? (0, serialize_1.firstLink)(item.text) : null;
        if (link)
            await requestPreview(tx, ws, link, me);
        if (!conversationId)
            conversationId = pid;
        prevId = pid;
        created.push(pid);
    }
    await notifyForNewPosts(tx, ctx, created, { parentId: parent?.id ?? null, quotedId: payload.quotedPostId, authorProtected: actor.isProtected });
    return created;
}
async function conversationMuted(db, userId, rootId) {
    if (!rootId)
        return false;
    const [m] = await db.select({ x: t.conversationMute.userId }).from(t.conversationMute).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.conversationMute.userId, userId), (0, drizzle_orm_1.eq)(t.conversationMute.rootPostId, rootId))).limit(1);
    return !!m;
}
async function notifyForNewPosts(tx, ctx, ids, o) {
    const ws = ctx.workspace.id;
    const me = ctx.actor.id;
    const followersOfMe = new Set((await tx.select({ id: t.follow.followerId }).from(t.follow).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.follow.workspaceId, ws), (0, drizzle_orm_1.eq)(t.follow.followeeId, me)))).map((f) => f.id));
    // Protected authors only notify people who can see the post.
    const canSee = (uid) => !o.authorProtected || followersOfMe.has(uid);
    const authorOf = async (id) => (await tx.select({ authorId: t.post.authorId }).from(t.post).where((0, drizzle_orm_1.eq)(t.post.id, id)).limit(1))[0];
    for (const [i, pid] of ids.entries()) {
        const post = (await tx.query.post.findFirst({ where: (0, drizzle_orm_1.eq)(t.post.id, pid), columns: { conversationId: true, replyToId: true }, with: { mentions: { columns: { userId: true } } } }));
        const notified = new Set([me]);
        if (i === 0 && o.parentId) {
            const parent = await authorOf(o.parentId);
            if (parent && !notified.has(parent.authorId) && canSee(parent.authorId) && !(await conversationMuted(tx, parent.authorId, post.conversationId))) {
                await (0, notifications_1.notify)(tx, ws, { recipientId: parent.authorId, actorId: me, type: "REPLY", postId: pid, dedupeKey: notifications_1.dedupeKeys.reply(pid, parent.authorId) });
            }
            if (parent)
                notified.add(parent.authorId);
        }
        if (i === 0 && o.quotedId) {
            const q = await authorOf(o.quotedId);
            if (q && !notified.has(q.authorId) && canSee(q.authorId)) {
                await (0, notifications_1.notify)(tx, ws, { recipientId: q.authorId, actorId: me, type: "QUOTE", postId: pid, dedupeKey: notifications_1.dedupeKeys.quote(pid) });
                notified.add(q.authorId);
            }
        }
        for (const m of post.mentions) {
            if (notified.has(m.userId) || !canSee(m.userId))
                continue;
            if (await conversationMuted(tx, m.userId, post.conversationId))
                continue;
            await (0, notifications_1.notify)(tx, ws, { recipientId: m.userId, actorId: me, type: "MENTION", postId: pid, dedupeKey: notifications_1.dedupeKeys.mention(pid, m.userId) });
            notified.add(m.userId);
        }
        if (i === 0 && !post.replyToId) {
            const subs = await tx.select({ id: t.follow.followerId }).from(t.follow).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.follow.workspaceId, ws), (0, drizzle_orm_1.eq)(t.follow.followeeId, me), (0, drizzle_orm_1.eq)(t.follow.notify, true)));
            for (const sub of subs) {
                if (notified.has(sub.id))
                    continue;
                await (0, notifications_1.notify)(tx, ws, { recipientId: sub.id, actorId: me, type: "SUBSCRIBED_POST", postId: pid, dedupeKey: notifications_1.dedupeKeys.subscribed(pid, sub.id) });
            }
        }
    }
}
async function createPost(s, payload) {
    await s.limit(`post:${s.ctx.actor.id}`, 60, 600, "You’ve posted a lot in a short time. Take a breather and try again soon.");
    const ids = await s.tx.transaction((tx) => publishThread(tx, s.ctx, payload, { clientKey: payload.clientKey }));
    const g = await (0, graph_1.loadViewerGraph)(s.tx, s.ctx);
    return (0, serialize_1.visiblePosts)(s.tx, s.ctx, g, ids);
}
// ------------------------------------------------------------------------------
// Interactions
// ------------------------------------------------------------------------------
async function setLike(s, postId, on) {
    await s.limit(`like:${s.ctx.actor.id}`, 300, 600);
    const ws = s.ctx.workspace.id;
    const me = s.ctx.actor.id;
    const g = await (0, graph_1.loadViewerGraph)(s.tx, s.ctx);
    const post = await loadVisiblePost(s.tx, s.ctx, g, postId);
    if (on) {
        await s.tx.insert(t.like).values({ workspaceId: ws, userId: me, postId }).onConflictDoNothing();
        if (!(await conversationMuted(s.tx, post.authorId, post.conversationId ?? post.id)))
            await (0, notifications_1.notify)(s.tx, ws, { recipientId: post.authorId, actorId: me, type: "LIKE", postId, dedupeKey: notifications_1.dedupeKeys.like(me, postId) });
    }
    else {
        await s.tx.delete(t.like).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.like.workspaceId, ws), (0, drizzle_orm_1.eq)(t.like.userId, me), (0, drizzle_orm_1.eq)(t.like.postId, postId)));
        await (0, notifications_1.retractNotification)(s.tx, ws, notifications_1.dedupeKeys.like(me, postId));
    }
    return one(s.tx, s.ctx, g, postId);
}
async function setRepost(s, postId, on) {
    await s.limit(`repost:${s.ctx.actor.id}`, 200, 600);
    const ws = s.ctx.workspace.id;
    const me = s.ctx.actor.id;
    const g = await (0, graph_1.loadViewerGraph)(s.tx, s.ctx);
    const post = await loadVisiblePost(s.tx, s.ctx, g, postId);
    if (on) {
        if (!(0, policy_1.canRepost)(g, post.author))
            throw (0, api_error_1.forbidden)("Posts from protected accounts can’t be reposted.");
        await s.tx.insert(t.repost).values({ workspaceId: ws, userId: me, postId }).onConflictDoNothing();
        if (!(await conversationMuted(s.tx, post.authorId, post.conversationId ?? post.id)))
            await (0, notifications_1.notify)(s.tx, ws, { recipientId: post.authorId, actorId: me, type: "REPOST", postId, dedupeKey: notifications_1.dedupeKeys.repost(me, postId) });
    }
    else {
        await s.tx.delete(t.repost).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.repost.workspaceId, ws), (0, drizzle_orm_1.eq)(t.repost.userId, me), (0, drizzle_orm_1.eq)(t.repost.postId, postId)));
        await (0, notifications_1.retractNotification)(s.tx, ws, notifications_1.dedupeKeys.repost(me, postId));
    }
    return one(s.tx, s.ctx, g, postId);
}
async function setBookmark(s, postId, on) {
    const ws = s.ctx.workspace.id;
    const g = await (0, graph_1.loadViewerGraph)(s.tx, s.ctx);
    if (on) {
        await loadVisiblePost(s.tx, s.ctx, g, postId);
        await s.tx.insert(t.bookmark).values({ workspaceId: ws, userId: s.ctx.actor.id, postId }).onConflictDoNothing();
    }
    else {
        await s.tx.delete(t.bookmark).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.bookmark.workspaceId, ws), (0, drizzle_orm_1.eq)(t.bookmark.userId, s.ctx.actor.id), (0, drizzle_orm_1.eq)(t.bookmark.postId, postId)));
    }
    const map = await (0, serialize_1.serializePosts)(s.tx, s.ctx, g, [postId]);
    const p = map.get(postId);
    if (!(0, serialize_1.isPost)(p))
        throw new api_error_1.ApiError("GONE", "This post is no longer available.");
    return p;
}
async function clearBookmarks(s) {
    const r = await s.tx.delete(t.bookmark).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.bookmark.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.eq)(t.bookmark.userId, s.ctx.actor.id))).returning({ p: t.bookmark.postId });
    return { removed: r.length };
}
const livePost = (s, postId) => s.tx.select().from(t.post).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.post.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.eq)(t.post.id, postId), (0, drizzle_orm_1.isNull)(t.post.deletedAt))).limit(1).then((r) => r[0]);
async function setPinned(s, postId, on) {
    const post = await livePost(s, postId);
    if (!post)
        throw (0, api_error_1.notFound)("That post");
    if (post.authorId !== s.ctx.actor.id)
        throw (0, api_error_1.forbidden)("You can only pin your own posts.");
    await s.tx.update(t.user).set({ pinnedPostId: on ? postId : null }).where((0, drizzle_orm_1.eq)(t.user.id, s.ctx.actor.id));
    return { pinnedPostId: on ? postId : null };
}
async function deletePost(s, postId) {
    const [post] = await s.tx.select().from(t.post).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.post.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.eq)(t.post.id, postId))).limit(1);
    if (!post)
        throw (0, api_error_1.notFound)("That post");
    if (post.authorId !== s.ctx.actor.id)
        throw (0, api_error_1.forbidden)("You can only delete your own posts.");
    if (post.deletedAt)
        return { deleted: true };
    await s.tx.update(t.post).set({ deletedAt: new Date() }).where((0, drizzle_orm_1.eq)(t.post.id, postId));
    await s.tx.update(t.user).set({ pinnedPostId: null }).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.user.id, s.ctx.actor.id), (0, drizzle_orm_1.eq)(t.user.pinnedPostId, postId)));
    // Notifications whose target was this post stay; the read path renders them as unavailable.
    return { deleted: true };
}
async function setHiddenReply(s, postId, hidden) {
    const ws = s.ctx.workspace.id;
    const reply = await livePost(s, postId);
    if (!reply || !reply.replyToId || !reply.conversationId)
        throw (0, api_error_1.notFound)("That reply");
    const [root] = await s.tx.select().from(t.post).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.post.workspaceId, ws), (0, drizzle_orm_1.eq)(t.post.id, reply.conversationId))).limit(1);
    if (!root || root.authorId !== s.ctx.actor.id)
        throw (0, api_error_1.forbidden)("Only the person who started the conversation can hide replies.");
    if (reply.authorId === s.ctx.actor.id)
        throw (0, api_error_1.invalid)("You can’t hide your own reply.");
    if (hidden)
        await s.tx.insert(t.hiddenReply).values({ workspaceId: ws, postId, hiddenById: s.ctx.actor.id }).onConflictDoNothing();
    else
        await s.tx.delete(t.hiddenReply).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.hiddenReply.workspaceId, ws), (0, drizzle_orm_1.eq)(t.hiddenReply.postId, postId)));
    const g = await (0, graph_1.loadViewerGraph)(s.tx, s.ctx);
    return one(s.tx, s.ctx, g, postId);
}
async function setConversationMute(s, postId, muted) {
    const ws = s.ctx.workspace.id;
    const g = await (0, graph_1.loadViewerGraph)(s.tx, s.ctx);
    const post = await loadVisiblePost(s.tx, s.ctx, g, postId);
    const rootPostId = post.conversationId ?? post.id;
    if (muted)
        await s.tx.insert(t.conversationMute).values({ workspaceId: ws, userId: s.ctx.actor.id, rootPostId }).onConflictDoNothing();
    else
        await s.tx.delete(t.conversationMute).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.conversationMute.workspaceId, ws), (0, drizzle_orm_1.eq)(t.conversationMute.userId, s.ctx.actor.id), (0, drizzle_orm_1.eq)(t.conversationMute.rootPostId, rootPostId)));
    return one(s.tx, s.ctx, g, postId);
}
async function vote(s, postId, optionId) {
    const ws = s.ctx.workspace.id;
    const g = await (0, graph_1.loadViewerGraph)(s.tx, s.ctx);
    const post = await loadVisiblePost(s.tx, s.ctx, g, postId);
    const poll = await s.tx.query.poll.findFirst({ where: (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.poll.workspaceId, ws), (0, drizzle_orm_1.eq)(t.poll.postId, postId)), with: { options: true } });
    if (!poll)
        throw (0, api_error_1.notFound)("That poll");
    if (post.authorId === s.ctx.actor.id)
        throw (0, api_error_1.forbidden)("You can’t vote in your own poll.");
    if (poll.endsAt.getTime() <= Date.now())
        throw new api_error_1.ApiError("CONFLICT", "This poll has ended.");
    if (!poll.options.some((o) => o.id === optionId))
        throw (0, api_error_1.invalid)("That choice isn’t part of this poll.");
    try {
        await s.tx.transaction(async (tx) => {
            // Re-check the deadline inside the transaction.
            const [fresh] = await tx.select({ endsAt: t.poll.endsAt }).from(t.poll).where((0, drizzle_orm_1.eq)(t.poll.id, poll.id));
            if (!fresh || fresh.endsAt.getTime() <= Date.now())
                throw new api_error_1.ApiError("CONFLICT", "This poll has ended.");
            await tx.insert(t.pollVote).values({ workspaceId: ws, pollId: poll.id, userId: s.ctx.actor.id, optionId });
        });
    }
    catch (e) {
        if (e instanceof api_error_1.ApiError)
            throw e;
        if ((0, messages_1.isUnique)(e))
            throw new api_error_1.ApiError("CONFLICT", "You already voted in this poll.");
        throw e;
    }
    return one(s.tx, s.ctx, g, postId);
}
async function getPost(s, postId) {
    const g = await (0, graph_1.loadViewerGraph)(s.tx, s.ctx);
    const map = await (0, serialize_1.serializePosts)(s.tx, s.ctx, g, [postId]);
    return map.get(postId) ?? { id: postId, unavailable: "not_found" };
}
// ------------------------------------------------------------------------------
// Detail, conversation, engagement lists
// ------------------------------------------------------------------------------
async function postDetail(s, postId, opts) {
    const ws = s.ctx.workspace.id;
    const g = await (0, graph_1.loadViewerGraph)(s.tx, s.ctx);
    const focalMap = await (0, serialize_1.serializePosts)(s.tx, s.ctx, g, [postId]);
    const focal = focalMap.get(postId) ?? { id: postId, unavailable: "not_found" };
    if (!(0, serialize_1.isPost)(focal))
        return { focal, ancestors: [], replies: [], nextCursor: null, hiddenReplyCount: 0, posts: [] };
    // Ancestors (parent chain), including tombstones.
    const parentOf = async (id) => (await s.tx.select({ replyToId: t.post.replyToId }).from(t.post).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.post.workspaceId, ws), (0, drizzle_orm_1.eq)(t.post.id, id))).limit(1))[0];
    const chain = [];
    let cur = await parentOf(postId);
    while (cur?.replyToId && chain.length < 40) {
        chain.unshift(cur.replyToId);
        cur = await parentOf(cur.replyToId);
    }
    const ancMap = await (0, serialize_1.serializePosts)(s.tx, s.ctx, g, chain);
    const ancestors = chain.map((id) => ancMap.get(id)).filter(Boolean);
    // Direct replies.
    const offset = opts.cursor ? Math.max(0, parseInt(opts.cursor, 10) || 0) : 0;
    const PAGE = 20;
    const hiddenCond = opts.hidden
        ? (0, drizzle_orm_1.sql) `EXISTS (SELECT 1 FROM ${t.hiddenReply} h WHERE h."postId" = ${t.post.id})`
        : (0, drizzle_orm_1.sql) `NOT EXISTS (SELECT 1 FROM ${t.hiddenReply} h WHERE h."postId" = ${t.post.id})`;
    const replyRows = await s.tx
        .select({
        id: t.post.id,
        authorId: t.post.authorId,
        createdAt: t.post.createdAt,
        likes: (0, drizzle_orm_1.sql) `(SELECT count(*) FROM ${t.like} l WHERE l."postId" = ${t.post.id})`.mapWith(Number),
    })
        .from(t.post)
        .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.post.workspaceId, ws), (0, drizzle_orm_1.eq)(t.post.replyToId, postId), (0, drizzle_orm_1.isNull)(t.post.deletedAt), hiddenCond))
        .limit(500);
    const ordered = replyRows
        .filter((r) => !g.muting.has(r.authorId) || opts.hidden)
        .sort((a, b) => {
        const rank = (r) => (r.authorId === focal.author.id ? 0 : r.authorId === g.id ? 1 : g.following.has(r.authorId) ? 2 : 3);
        return rank(a) - rank(b) || b.likes - a.likes || a.createdAt.getTime() - b.createdAt.getTime();
    });
    const pageIds = ordered.slice(offset, offset + PAGE).map((r) => r.id);
    const replyMap = await (0, serialize_1.serializePosts)(s.tx, s.ctx, g, pageIds);
    const replies = pageIds.map((id) => replyMap.get(id)).filter(serialize_1.isPost);
    const hiddenReplyCount = opts.hidden
        ? replies.length
        : Number((await s.tx
            .select({ n: (0, drizzle_orm_1.count)() })
            .from(t.post)
            .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.post.workspaceId, ws), (0, drizzle_orm_1.eq)(t.post.replyToId, postId), (0, drizzle_orm_1.isNull)(t.post.deletedAt), (0, drizzle_orm_1.sql) `EXISTS (SELECT 1 FROM ${t.hiddenReply} h WHERE h."postId" = ${t.post.id})`)))[0]?.n ?? 0);
    // Owner insights: record a detail open by someone other than the author (one per day).
    if (focal.author.id !== g.id && !opts.cursor && s.ctx.member) {
        const day = new Date().toISOString().slice(0, 10);
        await s.tx.insert(t.postEvent).values({ id: (0, exports.rid)(), workspaceId: ws, postId, actorId: g.id, type: "detail_open", dedupeKey: `open:${postId}:${g.id}:${day}` }).onConflictDoNothing();
    }
    return { focal, ancestors, replies, nextCursor: offset + PAGE < ordered.length ? String(offset + PAGE) : null, hiddenReplyCount, posts: [] };
}
async function engagementUsers(s, postId, kind, cursor) {
    const ws = s.ctx.workspace.id;
    const g = await (0, graph_1.loadViewerGraph)(s.tx, s.ctx);
    await loadVisiblePost(s.tx, s.ctx, g, postId);
    const offset = cursor ? parseInt(cursor, 10) || 0 : 0;
    const PAGE = 30;
    const user = { columns: { ...graph_1.userColumns, bio: true }, with: graph_1.userWith };
    const rows = kind === "likes"
        ? await s.tx.query.like.findMany({ where: (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.like.workspaceId, ws), (0, drizzle_orm_1.eq)(t.like.postId, postId)), orderBy: [(0, drizzle_orm_1.desc)(t.like.createdAt)], offset, limit: PAGE + 1, with: { user } })
        : await s.tx.query.repost.findMany({ where: (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.repost.workspaceId, ws), (0, drizzle_orm_1.eq)(t.repost.postId, postId)), orderBy: [(0, drizzle_orm_1.desc)(t.repost.createdAt)], offset, limit: PAGE + 1, with: { user } });
    const visible = rows.slice(0, PAGE).filter((r) => !r.user.suspended && !g.blockedBy.has(r.user.id) && !g.blocking.has(r.user.id));
    const rel = await (0, graph_1.relationshipsFor)(s.tx, s.ctx, g, visible.map((r) => r.user.id));
    const items = visible.map((r) => ({ user: (0, graph_1.toUserDTO)(r.user), bio: r.user.bio, relationship: rel.get(r.user.id), isSelf: r.user.id === g.id }));
    return { items, nextCursor: rows.length > PAGE ? String(offset + PAGE) : null };
}
const likedBy = (s, postId, cursor) => engagementUsers(s, postId, "likes", cursor);
exports.likedBy = likedBy;
const repostedBy = (s, postId, cursor) => engagementUsers(s, postId, "reposts", cursor);
exports.repostedBy = repostedBy;
async function quotesOf(s, postId, cursor) {
    const ws = s.ctx.workspace.id;
    const g = await (0, graph_1.loadViewerGraph)(s.tx, s.ctx);
    await loadVisiblePost(s.tx, s.ctx, g, postId);
    const before = cursor ? new Date(cursor) : undefined;
    const rows = await s.tx
        .select({ id: t.post.id, createdAt: t.post.createdAt })
        .from(t.post)
        .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.post.workspaceId, ws), (0, drizzle_orm_1.eq)(t.post.quotedPostId, postId), (0, drizzle_orm_1.isNull)(t.post.deletedAt), before ? (0, drizzle_orm_1.lt)(t.post.createdAt, before) : undefined))
        .orderBy((0, drizzle_orm_1.desc)(t.post.createdAt))
        .limit(21);
    const posts = await (0, serialize_1.visiblePosts)(s.tx, s.ctx, g, rows.slice(0, 20).map((r) => r.id));
    return {
        entries: posts.map((p) => ({ key: `p:${p.id}`, postId: p.id, sortAt: p.createdAt })),
        posts,
        nextCursor: rows.length > 20 ? rows[19].createdAt.toISOString() : null,
    };
}
/** Owner-only activity, computed from recorded events. No impressions are fabricated. */
async function postActivity(s, postId) {
    const ws = s.ctx.workspace.id;
    const post = await livePost(s, postId);
    if (!post)
        throw (0, api_error_1.notFound)("That post");
    if (post.authorId !== s.ctx.actor.id)
        throw (0, api_error_1.forbidden)("Only the author can see post activity.");
    const n = async (q) => Number((await q)[0]?.n ?? 0);
    const likes = await n(s.tx.select({ n: (0, drizzle_orm_1.count)() }).from(t.like).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.like.workspaceId, ws), (0, drizzle_orm_1.eq)(t.like.postId, postId))));
    const reposts = await n(s.tx.select({ n: (0, drizzle_orm_1.count)() }).from(t.repost).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.repost.workspaceId, ws), (0, drizzle_orm_1.eq)(t.repost.postId, postId))));
    const quotes = await n(s.tx.select({ n: (0, drizzle_orm_1.count)() }).from(t.post).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.post.workspaceId, ws), (0, drizzle_orm_1.eq)(t.post.quotedPostId, postId), (0, drizzle_orm_1.isNull)(t.post.deletedAt))));
    const replies = await n(s.tx.select({ n: (0, drizzle_orm_1.count)() }).from(t.post).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.post.workspaceId, ws), (0, drizzle_orm_1.eq)(t.post.replyToId, postId), (0, drizzle_orm_1.isNull)(t.post.deletedAt))));
    const bookmarks = await n(s.tx.select({ n: (0, drizzle_orm_1.count)() }).from(t.bookmark).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.bookmark.workspaceId, ws), (0, drizzle_orm_1.eq)(t.bookmark.postId, postId))));
    const opens = await n(s.tx.select({ n: (0, drizzle_orm_1.count)() }).from(t.postEvent).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.postEvent.workspaceId, ws), (0, drizzle_orm_1.eq)(t.postEvent.postId, postId), (0, drizzle_orm_1.eq)(t.postEvent.type, "detail_open"))));
    const likeRows = await s.tx.select({ createdAt: t.like.createdAt }).from(t.like).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.like.workspaceId, ws), (0, drizzle_orm_1.eq)(t.like.postId, postId)));
    const repostRows = await s.tx.select({ createdAt: t.repost.createdAt }).from(t.repost).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.repost.workspaceId, ws), (0, drizzle_orm_1.eq)(t.repost.postId, postId)));
    const days = [];
    for (let i = 6; i >= 0; i--)
        days.push({ day: new Date(Date.now() - i * 86400_000).toISOString().slice(0, 10), engagements: 0 });
    for (const r of [...likeRows, ...repostRows]) {
        const d = days.find((x) => x.day === r.createdAt.toISOString().slice(0, 10));
        if (d)
            d.engagements++;
    }
    return { likes, reposts, quotes, replies, bookmarks, detailOpens: opens, last7Days: days, recordedSince: post.createdAt.toISOString() };
}
//# sourceMappingURL=posts.js.map