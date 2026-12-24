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
exports.getProfile = getProfile;
exports.follow = follow;
exports.unfollow = unfollow;
exports.setProfileNotify = setProfileNotify;
exports.listFollowRequests = listFollowRequests;
exports.respondToFollowRequest = respondToFollowRequest;
exports.setBlock = setBlock;
exports.setMute = setMute;
exports.connections = connections;
exports.suggestions = suggestions;
exports.blockedAccounts = blockedAccounts;
exports.mutedAccounts = mutedAccounts;
exports.updateProfile = updateProfile;
exports.updateAccount = updateAccount;
exports.mentionSuggestions = mentionSuggestions;
/**
 * Profiles, follows, follow requests, blocks, mutes, connection lists, suggestions and account
 * settings. Ported from web/src/server/services/users.ts; same rules and answers.
 */
const drizzle_orm_1 = require("drizzle-orm");
const t = __importStar(require("../db/schema"));
const api_error_1 = require("../common/api-error");
const text_1 = require("@ischoolie/shared/text");
const policy_1 = require("./policy");
const graph_1 = require("./graph");
const notifications_1 = require("./notifications");
const messages_1 = require("./messages");
const posts_1 = require("./posts");
const n = async (q) => Number((await q)[0]?.n ?? 0);
async function findByHandle(s, handle) {
    const u = await s.tx.query.user.findFirst({
        where: (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.user.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.eq)(t.user.handleLower, handle.toLowerCase())),
        with: graph_1.userWith,
    });
    if (!u)
        throw (0, api_error_1.notFound)("That account");
    return u;
}
async function getProfile(s, handle) {
    const ws = s.ctx.workspace.id;
    const g = await (0, graph_1.loadViewerGraph)(s.tx, s.ctx);
    const u = await findByHandle(s, handle);
    const access = (0, policy_1.authorAccess)(g, u);
    const canView = access === "ok";
    const followersCount = await n(s.tx.select({ n: (0, drizzle_orm_1.count)() }).from(t.follow).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.follow.workspaceId, ws), (0, drizzle_orm_1.eq)(t.follow.followeeId, u.id))));
    const followingCount = await n(s.tx.select({ n: (0, drizzle_orm_1.count)() }).from(t.follow).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.follow.workspaceId, ws), (0, drizzle_orm_1.eq)(t.follow.followerId, u.id))));
    const postsCount = await n(s.tx.select({ n: (0, drizzle_orm_1.count)() }).from(t.post).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.post.workspaceId, ws), (0, drizzle_orm_1.eq)(t.post.authorId, u.id), (0, drizzle_orm_1.isNull)(t.post.deletedAt))));
    const likesCount = canView
        ? await n(s.tx
            .select({ n: (0, drizzle_orm_1.count)() })
            .from(t.like)
            .innerJoin(t.post, (0, drizzle_orm_1.eq)(t.post.id, t.like.postId))
            .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.like.workspaceId, ws), (0, drizzle_orm_1.eq)(t.like.userId, u.id), (0, drizzle_orm_1.isNull)(t.post.deletedAt))))
        : 0;
    const mediaCount = canView
        ? await n(s.tx
            .select({ n: (0, drizzle_orm_1.count)() })
            .from(t.post)
            .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.post.workspaceId, ws), (0, drizzle_orm_1.eq)(t.post.authorId, u.id), (0, drizzle_orm_1.isNull)(t.post.deletedAt), (0, drizzle_orm_1.sql) `EXISTS (SELECT 1 FROM ${t.postMedia} pm WHERE pm."postId" = ${t.post.id})`)))
        : 0;
    const listedCount = await n(s.tx
        .select({ n: (0, drizzle_orm_1.count)() })
        .from(t.listMember)
        .innerJoin(t.list, (0, drizzle_orm_1.eq)(t.list.id, t.listMember.listId))
        .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.listMember.workspaceId, ws), (0, drizzle_orm_1.eq)(t.listMember.userId, u.id), (0, drizzle_orm_1.eq)(t.list.isPrivate, false))));
    const rel = await (0, graph_1.relationshipsFor)(s.tx, s.ctx, g, [u.id]);
    const relationship = rel.get(u.id);
    const isSelf = u.id === g.id;
    let canMessage = !isSelf && !relationship.blocking && !relationship.blockedBy && !u.suspended;
    if (canMessage && u.dmPolicy === "FOLLOWING" && !g.followers.has(u.id))
        canMessage = false;
    return {
        ...(0, graph_1.toUserDTO)(u),
        bio: access === "suspended" ? "" : u.bio,
        location: access === "suspended" ? "" : u.location,
        website: access === "suspended" ? "" : u.website,
        bannerUrl: access === "suspended" ? null : (0, graph_1.mediaUrl)(u.bannerMediaId),
        avatarMediaId: u.avatarMediaId,
        bannerMediaId: u.bannerMediaId,
        createdAt: u.createdAt.toISOString(),
        followersCount,
        followingCount,
        postsCount,
        likesCount,
        mediaCount,
        listedCount,
        pinnedPostId: canView ? u.pinnedPostId : null,
        isSelf,
        suspended: u.suspended,
        canViewContent: canView,
        relationship,
        dmPolicy: u.dmPolicy,
        canMessage,
    };
}
const blockBetween = (ws, a, b) => (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.block.workspaceId, ws), (0, drizzle_orm_1.or)((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.block.blockerId, a), (0, drizzle_orm_1.eq)(t.block.blockedId, b)), (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.block.blockerId, b), (0, drizzle_orm_1.eq)(t.block.blockedId, a))));
async function follow(s, handle) {
    await s.limit(`follow:${s.ctx.actor.id}`, 200, 3600);
    const ws = s.ctx.workspace.id;
    const me = s.ctx.actor.id;
    const target = await findByHandle(s, handle);
    if (target.id === me)
        throw (0, api_error_1.invalid)("You can’t follow yourself.");
    if (target.suspended)
        throw (0, api_error_1.forbidden)("This account is suspended.");
    const [block] = await s.tx.select({ blockerId: t.block.blockerId }).from(t.block).where(blockBetween(ws, me, target.id)).limit(1);
    if (block)
        throw new api_error_1.ApiError("BLOCKED", block.blockerId === me ? "Unblock this account to follow it." : "You can’t follow this account.");
    if (target.isProtected) {
        const [already] = await s.tx.select({ x: t.follow.followerId }).from(t.follow).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.follow.followerId, me), (0, drizzle_orm_1.eq)(t.follow.followeeId, target.id))).limit(1);
        if (!already) {
            await s.tx.insert(t.followRequest).values({ id: (0, posts_1.rid)(), workspaceId: ws, requesterId: me, targetId: target.id }).onConflictDoNothing();
            await (0, notifications_1.notify)(s.tx, ws, { recipientId: target.id, actorId: me, type: "FOLLOW_REQUEST", dedupeKey: notifications_1.dedupeKeys.followRequest(me, target.id) });
            return getProfile(s, handle);
        }
    }
    else {
        await s.tx.insert(t.follow).values({ workspaceId: ws, followerId: me, followeeId: target.id }).onConflictDoNothing();
        await (0, notifications_1.notify)(s.tx, ws, { recipientId: target.id, actorId: me, type: "FOLLOW", dedupeKey: notifications_1.dedupeKeys.follow(me, target.id) });
    }
    return getProfile(s, handle);
}
async function unfollow(s, handle) {
    const ws = s.ctx.workspace.id;
    const me = s.ctx.actor.id;
    const target = await findByHandle(s, handle);
    await s.tx.delete(t.follow).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.follow.workspaceId, ws), (0, drizzle_orm_1.eq)(t.follow.followerId, me), (0, drizzle_orm_1.eq)(t.follow.followeeId, target.id)));
    // Cancels a pending request too.
    await s.tx.delete(t.followRequest).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.followRequest.workspaceId, ws), (0, drizzle_orm_1.eq)(t.followRequest.requesterId, me), (0, drizzle_orm_1.eq)(t.followRequest.targetId, target.id)));
    await (0, notifications_1.retractNotification)(s.tx, ws, notifications_1.dedupeKeys.followRequest(me, target.id));
    return getProfile(s, handle);
}
async function setProfileNotify(s, handle, on) {
    const target = await findByHandle(s, handle);
    const r = await s.tx
        .update(t.follow)
        .set({ notify: on })
        .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.follow.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.eq)(t.follow.followerId, s.ctx.actor.id), (0, drizzle_orm_1.eq)(t.follow.followeeId, target.id)));
    if (!r.rowCount)
        throw (0, api_error_1.invalid)("Follow this account to get alerts for its posts.");
    return getProfile(s, handle);
}
const withBio = { columns: { ...graph_1.userColumns, bio: true }, with: graph_1.userWith };
async function listFollowRequests(s) {
    const ws = s.ctx.workspace.id;
    const g = await (0, graph_1.loadViewerGraph)(s.tx, s.ctx);
    const incoming = await s.tx.query.followRequest.findMany({
        where: (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.followRequest.workspaceId, ws), (0, drizzle_orm_1.eq)(t.followRequest.targetId, s.ctx.actor.id)),
        orderBy: [(0, drizzle_orm_1.desc)(t.followRequest.createdAt)],
        with: { requester: withBio },
    });
    const outgoing = await s.tx.query.followRequest.findMany({
        where: (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.followRequest.workspaceId, ws), (0, drizzle_orm_1.eq)(t.followRequest.requesterId, s.ctx.actor.id)),
        orderBy: [(0, drizzle_orm_1.desc)(t.followRequest.createdAt)],
        with: { target: withBio },
    });
    const rel = await (0, graph_1.relationshipsFor)(s.tx, s.ctx, g, [...incoming.map((r) => r.requesterId), ...outgoing.map((r) => r.targetId)]);
    return {
        incoming: incoming.map((r) => ({ id: r.id, createdAt: r.createdAt.toISOString(), user: (0, graph_1.toUserDTO)(r.requester), bio: r.requester.bio, relationship: rel.get(r.requesterId), isSelf: false })),
        outgoing: outgoing.map((r) => ({ id: r.id, createdAt: r.createdAt.toISOString(), user: (0, graph_1.toUserDTO)(r.target), bio: r.target.bio, relationship: rel.get(r.targetId), isSelf: false })),
    };
}
async function respondToFollowRequest(s, handle, accept) {
    const ws = s.ctx.workspace.id;
    const me = s.ctx.actor.id;
    const requester = await findByHandle(s, handle);
    const [req] = await s.tx.select().from(t.followRequest).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.followRequest.requesterId, requester.id), (0, drizzle_orm_1.eq)(t.followRequest.targetId, me))).limit(1);
    if (!req || req.workspaceId !== ws)
        throw (0, api_error_1.notFound)("That follow request");
    // The follow first: the database lets me add a follower only while their request exists.
    if (accept)
        await s.tx.insert(t.follow).values({ workspaceId: ws, followerId: requester.id, followeeId: me }).onConflictDoNothing();
    await s.tx.delete(t.followRequest).where((0, drizzle_orm_1.eq)(t.followRequest.id, req.id));
    // The request notification is mine (I'm its recipient), so I can delete it directly.
    await s.tx.delete(t.notification).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.notification.workspaceId, ws), (0, drizzle_orm_1.eq)(t.notification.dedupeKey, notifications_1.dedupeKeys.followRequest(requester.id, me))));
    if (accept)
        await (0, notifications_1.notify)(s.tx, ws, { recipientId: requester.id, actorId: me, type: "FOLLOW_ACCEPTED", dedupeKey: notifications_1.dedupeKeys.followAccepted(me, requester.id) });
    return { accepted: accept };
}
async function setBlock(s, handle, on) {
    const ws = s.ctx.workspace.id;
    const me = s.ctx.actor.id;
    const target = await findByHandle(s, handle);
    if (target.id === me)
        throw (0, api_error_1.invalid)("You can’t block yourself.");
    if (on) {
        await s.tx.insert(t.block).values({ workspaceId: ws, blockerId: me, blockedId: target.id }).onConflictDoNothing();
        // Blocking removes follows and pending requests in both directions, and the blocked person
        // from the blocker's lists.
        await s.tx
            .delete(t.follow)
            .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.follow.workspaceId, ws), (0, drizzle_orm_1.or)((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.follow.followerId, me), (0, drizzle_orm_1.eq)(t.follow.followeeId, target.id)), (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.follow.followerId, target.id), (0, drizzle_orm_1.eq)(t.follow.followeeId, me)))));
        await s.tx
            .delete(t.followRequest)
            .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.followRequest.workspaceId, ws), (0, drizzle_orm_1.or)((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.followRequest.requesterId, me), (0, drizzle_orm_1.eq)(t.followRequest.targetId, target.id)), (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.followRequest.requesterId, target.id), (0, drizzle_orm_1.eq)(t.followRequest.targetId, me)))));
        const myLists = (0, drizzle_orm_1.sql) `(SELECT l.id FROM ${t.list} l WHERE l."ownerId" = ${me})`;
        await s.tx.delete(t.listMember).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.listMember.workspaceId, ws), (0, drizzle_orm_1.eq)(t.listMember.userId, target.id), (0, drizzle_orm_1.sql) `${t.listMember.listId} IN ${myLists}`));
        await s.tx.delete(t.listSubscription).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.listSubscription.workspaceId, ws), (0, drizzle_orm_1.eq)(t.listSubscription.userId, target.id), (0, drizzle_orm_1.sql) `${t.listSubscription.listId} IN ${myLists}`));
    }
    else {
        await s.tx.delete(t.block).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.block.workspaceId, ws), (0, drizzle_orm_1.eq)(t.block.blockerId, me), (0, drizzle_orm_1.eq)(t.block.blockedId, target.id)));
    }
    return getProfile(s, handle);
}
async function setMute(s, handle, on) {
    const ws = s.ctx.workspace.id;
    const target = await findByHandle(s, handle);
    if (target.id === s.ctx.actor.id)
        throw (0, api_error_1.invalid)("You can’t mute yourself.");
    if (on)
        await s.tx.insert(t.mute).values({ workspaceId: ws, muterId: s.ctx.actor.id, mutedId: target.id }).onConflictDoNothing();
    else
        await s.tx.delete(t.mute).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.mute.workspaceId, ws), (0, drizzle_orm_1.eq)(t.mute.muterId, s.ctx.actor.id), (0, drizzle_orm_1.eq)(t.mute.mutedId, target.id)));
    return getProfile(s, handle);
}
async function userItems(s, g, users) {
    const visible = users.filter((u) => !u.suspended && !g.blockedBy.has(u.id));
    const rel = await (0, graph_1.relationshipsFor)(s.tx, s.ctx, g, visible.map((u) => u.id));
    return visible.map((u) => ({ user: (0, graph_1.toUserDTO)(u), bio: u.bio, relationship: rel.get(u.id), isSelf: u.id === g.id }));
}
/** Matches a search term against a user's handle or name (Prisma's contains / insensitive). */
const userMatches = (alias, q) => (0, drizzle_orm_1.sql) `(${drizzle_orm_1.sql.raw(`${alias}."handleLower"`)} LIKE ${`%${(0, messages_1.likeEscape)(q)}%`} OR ${drizzle_orm_1.sql.raw(`${alias}."displayName"`)} ILIKE ${`%${(0, messages_1.likeEscape)(q)}%`})`;
async function connections(s, handle, kind, opts) {
    const ws = s.ctx.workspace.id;
    const g = await (0, graph_1.loadViewerGraph)(s.tx, s.ctx);
    const u = await findByHandle(s, handle);
    if (!(0, policy_1.canViewProfileContent)(g, u))
        throw new api_error_1.ApiError(u.isProtected ? "PROTECTED" : "FORBIDDEN", "This list isn’t available.");
    const offset = opts.cursor ? parseInt(opts.cursor, 10) || 0 : 0;
    const PAGE = 30;
    const q = opts.q?.trim().toLowerCase();
    const other = kind === "followers" ? t.follow.followerId : t.follow.followeeId;
    const filter = q ? (0, drizzle_orm_1.sql) `EXISTS (SELECT 1 FROM ${t.user} u WHERE u.id = ${other} AND ${userMatches("u", q)})` : undefined;
    const rows = kind === "followers"
        ? (await s.tx.query.follow.findMany({
            where: (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.follow.workspaceId, ws), (0, drizzle_orm_1.eq)(t.follow.followeeId, u.id), filter),
            orderBy: [(0, drizzle_orm_1.desc)(t.follow.createdAt)],
            offset,
            limit: PAGE + 1,
            with: { follower: withBio },
        })).map((r) => r.follower)
        : (await s.tx.query.follow.findMany({
            where: (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.follow.workspaceId, ws), (0, drizzle_orm_1.eq)(t.follow.followerId, u.id), filter),
            orderBy: [(0, drizzle_orm_1.desc)(t.follow.createdAt)],
            offset,
            limit: PAGE + 1,
            with: { followee: withBio },
        })).map((r) => r.followee);
    return { items: await userItems(s, g, rows.slice(0, PAGE)), nextCursor: rows.length > PAGE ? String(offset + PAGE) : null };
}
/**
 * Suggestions ("Who to follow"): accounts followed by people you follow, ranked by how many of
 * them follow it, then those with a bio; excludes you, accounts you follow or requested, blocked
 * either way, muted and suspended.
 */
async function suggestions(s, limit = 3) {
    const ws = s.ctx.workspace.id;
    const g = await (0, graph_1.loadViewerGraph)(s.tx, s.ctx);
    const exclude = new Set([g.id, ...g.following, ...g.requested, ...g.blocking, ...g.blockedBy, ...g.muting]);
    const fof = g.following.size
        ? await s.tx
            .select({ id: t.follow.followeeId, n: (0, drizzle_orm_1.count)() })
            .from(t.follow)
            .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.follow.workspaceId, ws), (0, drizzle_orm_1.inArray)(t.follow.followerId, [...g.following])))
            .groupBy(t.follow.followeeId)
        : [];
    const score = new Map();
    for (const r of fof)
        if (!exclude.has(r.id))
            score.set(r.id, Number(r.n) * 10);
    const others = await s.tx.query.user.findMany({
        where: (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.user.workspaceId, ws), (0, drizzle_orm_1.eq)(t.user.suspended, false), (0, drizzle_orm_1.sql) `${t.user.id} NOT IN (${drizzle_orm_1.sql.join([...exclude].map((x) => (0, drizzle_orm_1.sql) `${x}`), (0, drizzle_orm_1.sql) `, `)})`),
        ...withBio,
    });
    for (const u of others)
        if (!score.has(u.id))
            score.set(u.id, u.bio ? 1 : 0);
    const ranked = others.filter((u) => u.avatarMediaId).sort((a, b) => (score.get(b.id) ?? 0) - (score.get(a.id) ?? 0) || a.handle.localeCompare(b.handle));
    return userItems(s, g, ranked.slice(0, limit));
}
async function blockedAccounts(s) {
    const g = await (0, graph_1.loadViewerGraph)(s.tx, s.ctx);
    const rows = await s.tx.query.block.findMany({
        where: (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.block.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.eq)(t.block.blockerId, s.ctx.actor.id)),
        orderBy: [(0, drizzle_orm_1.desc)(t.block.createdAt)],
        with: { blocked: withBio },
    });
    const rel = await (0, graph_1.relationshipsFor)(s.tx, s.ctx, g, rows.map((r) => r.blockedId));
    return rows.map((r) => ({ user: (0, graph_1.toUserDTO)(r.blocked), bio: r.blocked.bio, relationship: rel.get(r.blockedId), isSelf: false }));
}
async function mutedAccounts(s) {
    const g = await (0, graph_1.loadViewerGraph)(s.tx, s.ctx);
    const rows = await s.tx.query.mute.findMany({
        where: (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.mute.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.eq)(t.mute.muterId, s.ctx.actor.id)),
        orderBy: [(0, drizzle_orm_1.desc)(t.mute.createdAt)],
        with: { muted: withBio },
    });
    const rel = await (0, graph_1.relationshipsFor)(s.tx, s.ctx, g, rows.map((r) => r.mutedId));
    return rows.map((r) => ({ user: (0, graph_1.toUserDTO)(r.muted), bio: r.muted.bio, relationship: rel.get(r.mutedId), isSelf: false }));
}
async function updateProfile(s, data) {
    await s.limit(`profile:${s.ctx.actor.id}`, 30, 600);
    const ws = s.ctx.workspace.id;
    for (const mid of [data.avatarMediaId, data.bannerMediaId]) {
        if (!mid)
            continue;
        const [m] = await s.tx.select().from(t.mediaAsset).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.mediaAsset.workspaceId, ws), (0, drizzle_orm_1.eq)(t.mediaAsset.id, mid))).limit(1);
        if (!m || m.ownerId !== s.ctx.actor.id || m.kind !== "IMAGE" || m.status !== "READY")
            throw (0, api_error_1.invalid)("That image isn’t available. Upload it again.");
        if (m.scope !== "PROFILE")
            throw (0, api_error_1.invalid)("That image can’t be used as a profile image.");
    }
    await s.tx
        .update(t.user)
        .set({ displayName: data.displayName, bio: data.bio, location: data.location, website: data.website, avatarMediaId: data.avatarMediaId, bannerMediaId: data.bannerMediaId })
        .where((0, drizzle_orm_1.eq)(t.user.id, s.ctx.actor.id));
    return getProfile(s, s.ctx.actor.handle);
}
async function updateAccount(s, data) {
    const ws = s.ctx.workspace.id;
    const me = s.ctx.actor.id;
    const patch = {};
    if (data.isProtected !== undefined)
        patch.isProtected = data.isProtected;
    if (data.dmPolicy)
        patch.dmPolicy = data.dmPolicy;
    if (data.handle !== undefined && data.handle !== s.ctx.actor.handle) {
        const err = (0, text_1.validateHandle)(data.handle);
        if (err)
            throw (0, api_error_1.invalid)(err);
        const [taken] = await s.tx.select({ id: t.user.id }).from(t.user).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.user.workspaceId, ws), (0, drizzle_orm_1.eq)(t.user.handleLower, data.handle.toLowerCase()))).limit(1);
        if (taken && taken.id !== me)
            throw new api_error_1.ApiError("CONFLICT", "That username has been taken. Please choose another.");
        patch.handle = data.handle;
        patch.handleLower = data.handle.toLowerCase();
    }
    if (Object.keys(patch).length)
        await s.tx.update(t.user).set(patch).where((0, drizzle_orm_1.eq)(t.user.id, me));
    // Unprotecting approves all pending follow requests (legacy behaviour).
    if (data.isProtected === false) {
        const pending = await s.tx.select().from(t.followRequest).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.followRequest.workspaceId, ws), (0, drizzle_orm_1.eq)(t.followRequest.targetId, me)));
        if (pending.length) {
            await s.tx.insert(t.follow).values(pending.map((p) => ({ workspaceId: ws, followerId: p.requesterId, followeeId: me }))).onConflictDoNothing();
            await s.tx.delete(t.followRequest).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.followRequest.workspaceId, ws), (0, drizzle_orm_1.eq)(t.followRequest.targetId, me)));
        }
    }
    const [u] = await s.tx.select().from(t.user).where((0, drizzle_orm_1.eq)(t.user.id, me)).limit(1);
    return { handle: u.handle, isProtected: u.isProtected, dmPolicy: u.dmPolicy };
}
async function mentionSuggestions(s, q) {
    const ws = s.ctx.workspace.id;
    const g = await (0, graph_1.loadViewerGraph)(s.tx, s.ctx);
    const term = q.replace(/^@/, "").toLowerCase();
    const users = await s.tx.query.user.findMany({
        where: (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.user.workspaceId, ws), (0, drizzle_orm_1.eq)(t.user.suspended, false), (0, drizzle_orm_1.or)((0, drizzle_orm_1.sql) `${t.user.handleLower} LIKE ${`${(0, messages_1.likeEscape)(term)}%`}`, (0, drizzle_orm_1.ilike)(t.user.displayName, `%${(0, messages_1.likeEscape)(term)}%`))),
        ...withBio,
        // The old API took any 20 matches (no order); the first 20 by username are at least stable.
        orderBy: [(0, drizzle_orm_1.asc)(t.user.handleLower)],
        limit: 20,
    });
    return users
        .filter((u) => !g.blockedBy.has(u.id) && !g.blocking.has(u.id))
        .sort((a, b) => Number(g.following.has(b.id)) - Number(g.following.has(a.id)) || a.handle.localeCompare(b.handle))
        .slice(0, 6)
        .map(graph_1.toUserDTO);
}
//# sourceMappingURL=users.js.map