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
exports.ApiError = void 0;
exports.myLists = myLists;
exports.getList = getList;
exports.createList = createList;
exports.updateList = updateList;
exports.deleteList = deleteList;
exports.setListMember = setListMember;
exports.setListSubscription = setListSubscription;
exports.setListPin = setListPin;
exports.listPeople = listPeople;
exports.listsContaining = listsContaining;
exports.listsOwnedBy = listsOwnedBy;
exports.membershipFor = membershipFor;
exports.topics = topics;
exports.getTopic = getTopic;
exports.setTopicFollow = setTopicFollow;
exports.moments = moments;
exports.getMoment = getMoment;
exports.createMoment = createMoment;
exports.updateMoment = updateMoment;
exports.publishMoment = publishMoment;
exports.deleteMoment = deleteMoment;
/**
 * Lists ("circles"), topics ("interests") and moments ("stories"). Ported from
 * web/src/server/services/collections.ts; all reuse the central visibility policy and serializer.
 *
 * Lists the old queries returned in no defined order (subscribed, discover, a person's lists) are
 * newest first here, so they're stable.
 */
const drizzle_orm_1 = require("drizzle-orm");
const t = __importStar(require("../db/schema"));
const api_error_1 = require("../common/api-error");
Object.defineProperty(exports, "ApiError", { enumerable: true, get: function () { return api_error_1.ApiError; } });
const policy_1 = require("./policy");
const graph_1 = require("./graph");
const serialize_1 = require("./serialize");
const posts_1 = require("./posts");
/** List rows with their owner card and member/subscriber counts (the old listInclude). */
async function withListExtras(s, rows) {
    const ids = rows.map((r) => r.id);
    const owners = new Map((await (0, graph_1.userRows)(s.tx, s.ctx.workspace.id, [...new Set(rows.map((r) => r.ownerId))])).map((u) => [u.id, u]));
    const countOf = async (table) => new Map((await s.tx.select({ k: table.listId, n: (0, drizzle_orm_1.count)() }).from(table).where((0, serialize_1.inIds)(table.listId, ids)).groupBy(table.listId)).map((r) => [r.k, Number(r.n)]));
    const members = await countOf(t.listMember);
    const subs = await countOf(t.listSubscription);
    return rows.map((r) => ({ ...r, owner: owners.get(r.ownerId), members: members.get(r.id) ?? 0, subscriptions: subs.get(r.id) ?? 0 }));
}
async function listsWhere(s, where, orderBy, limit) {
    let q = s.tx.select().from(t.list).where(where).$dynamic();
    if (orderBy)
        q = q.orderBy(...orderBy);
    if (limit)
        q = q.limit(limit);
    return withListExtras(s, await q);
}
async function loadList(s, id) {
    return (await listsWhere(s, (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.list.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.eq)(t.list.id, id))))[0];
}
async function visibleList(s, id) {
    const l = await loadList(s, id);
    const g = await (0, graph_1.loadViewerGraph)(s.tx, s.ctx);
    // Private lists are visible only to their owner; blocked parties can't see each other's lists.
    if (!l || (l.isPrivate && l.ownerId !== s.ctx.actor.id) || (l.ownerId !== s.ctx.actor.id && (0, policy_1.authorAccess)(g, { ...l.owner, isProtected: false }) !== "ok"))
        throw (0, api_error_1.notFound)("That circle");
    return l;
}
async function listDTOs(s, rows) {
    const ids = rows.map((r) => r.id);
    const me = s.ctx.actor.id;
    const ws = s.ctx.workspace.id;
    const subs = await s.tx.select({ listId: t.listSubscription.listId }).from(t.listSubscription).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.listSubscription.workspaceId, ws), (0, drizzle_orm_1.eq)(t.listSubscription.userId, me), (0, serialize_1.inIds)(t.listSubscription.listId, ids)));
    const pins = await s.tx.select({ listId: t.listPin.listId }).from(t.listPin).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.listPin.workspaceId, ws), (0, drizzle_orm_1.eq)(t.listPin.userId, me), (0, serialize_1.inIds)(t.listPin.listId, ids)));
    const sub = new Set(subs.map((x) => x.listId));
    const pin = new Set(pins.map((x) => x.listId));
    return rows.map((l) => ({
        id: l.id,
        name: l.name,
        description: l.description,
        isPrivate: l.isPrivate,
        bannerUrl: (0, graph_1.mediaUrl)(l.bannerMediaId),
        bannerMediaId: l.bannerMediaId,
        owner: (0, graph_1.toUserDTO)(l.owner),
        memberCount: l.members,
        subscriberCount: l.subscriptions,
        viewer: { isOwner: l.ownerId === me, subscribed: sub.has(l.id), pinned: pin.has(l.id) },
        createdAt: l.createdAt.toISOString(),
    }));
}
const newest = [(0, drizzle_orm_1.desc)(t.list.createdAt), (0, drizzle_orm_1.desc)(t.list.id)];
const subscribedBy = (me) => (0, drizzle_orm_1.sql) `EXISTS (SELECT 1 FROM ${t.listSubscription} ls WHERE ls."listId" = ${t.list.id} AND ls."userId" = ${me})`;
async function myLists(s) {
    const ws = s.ctx.workspace.id;
    const me = s.ctx.actor.id;
    const g = await (0, graph_1.loadViewerGraph)(s.tx, s.ctx);
    const owned = await listsWhere(s, (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.list.workspaceId, ws), (0, drizzle_orm_1.eq)(t.list.ownerId, me)), [(0, drizzle_orm_1.desc)(t.list.createdAt)]);
    const subscribed = await listsWhere(s, (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.list.workspaceId, ws), (0, drizzle_orm_1.eq)(t.list.isPrivate, false), subscribedBy(me)), newest);
    const pinnedRows = await s.tx.select({ listId: t.listPin.listId }).from(t.listPin).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.listPin.workspaceId, ws), (0, drizzle_orm_1.eq)(t.listPin.userId, me))).orderBy((0, drizzle_orm_1.asc)(t.listPin.createdAt));
    const discover = await listsWhere(s, (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.list.workspaceId, ws), (0, drizzle_orm_1.eq)(t.list.isPrivate, false), (0, drizzle_orm_1.ne)(t.list.ownerId, me), (0, drizzle_orm_1.sql) `NOT ${subscribedBy(me)}`), newest, 10);
    const ok = (l) => l.ownerId === g.id || (!g.blockedBy.has(l.ownerId) && !g.blocking.has(l.ownerId) && !l.owner.suspended);
    const all = await listDTOs(s, [...owned, ...subscribed.filter(ok), ...discover.filter(ok)]);
    const byId = new Map(all.map((l) => [l.id, l]));
    return {
        pinned: pinnedRows.map((p) => byId.get(p.listId)).filter((x) => !!x),
        yours: [...owned, ...subscribed.filter(ok)].map((l) => byId.get(l.id)).filter(Boolean),
        discover: discover.filter(ok).map((l) => byId.get(l.id)).filter(Boolean),
    };
}
async function getList(s, id) {
    const l = await visibleList(s, id);
    return (await listDTOs(s, [l]))[0];
}
async function checkMedia(s, mediaId, scope, message) {
    if (!mediaId)
        return;
    const [m] = await s.tx.select().from(t.mediaAsset).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.mediaAsset.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.eq)(t.mediaAsset.id, mediaId))).limit(1);
    if (!m || m.ownerId !== s.ctx.actor.id || m.kind !== "IMAGE" || m.status !== "READY" || m.scope !== scope)
        throw (0, api_error_1.invalid)(message);
}
async function createList(s, data) {
    await s.limit(`list:${s.ctx.actor.id}`, 30, 3600);
    await checkMedia(s, data.bannerMediaId, "LIST", "That cover image isn’t available.");
    const [{ n }] = (await s.tx.select({ n: (0, drizzle_orm_1.count)() }).from(t.list).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.list.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.eq)(t.list.ownerId, s.ctx.actor.id))));
    if (Number(n) >= 100)
        throw (0, api_error_1.invalid)("You can own up to 100 lists.");
    const id = (0, posts_1.rid)();
    await s.tx.insert(t.list).values({ id, workspaceId: s.ctx.workspace.id, ownerId: s.ctx.actor.id, ...data });
    return getList(s, id);
}
async function ownedList(s, id) {
    const [l] = await s.tx.select().from(t.list).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.list.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.eq)(t.list.id, id))).limit(1);
    if (!l || (l.isPrivate && l.ownerId !== s.ctx.actor.id))
        throw (0, api_error_1.notFound)("That circle");
    if (l.ownerId !== s.ctx.actor.id)
        throw (0, api_error_1.forbidden)("Only the circle owner can do that.");
    return l;
}
async function updateList(s, id, data) {
    await ownedList(s, id);
    await checkMedia(s, data.bannerMediaId, "LIST", "That cover image isn’t available.");
    await s.tx.update(t.list).set(data).where((0, drizzle_orm_1.eq)(t.list.id, id));
    // Making a list private removes its subscribers (they can no longer see it).
    if (data.isPrivate) {
        await s.tx.delete(t.listSubscription).where((0, drizzle_orm_1.eq)(t.listSubscription.listId, id));
        await s.tx.delete(t.listPin).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.listPin.listId, id), (0, drizzle_orm_1.ne)(t.listPin.userId, s.ctx.actor.id)));
    }
    return getList(s, id);
}
async function deleteList(s, id) {
    await ownedList(s, id);
    await s.tx.delete(t.list).where((0, drizzle_orm_1.eq)(t.list.id, id));
    return { deleted: true };
}
const byHandle = async (s, handle) => (await s.tx.select().from(t.user).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.user.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.eq)(t.user.handleLower, handle.toLowerCase()))).limit(1))[0];
async function setListMember(s, id, handle, on) {
    await ownedList(s, id);
    const ws = s.ctx.workspace.id;
    const u = await byHandle(s, handle);
    if (!u)
        throw (0, api_error_1.notFound)("That account");
    if (on) {
        const g = await (0, graph_1.loadViewerGraph)(s.tx, s.ctx);
        if (g.blockedBy.has(u.id))
            throw (0, api_error_1.forbidden)("You can’t add this account to lists.");
        if (g.blocking.has(u.id))
            throw (0, api_error_1.forbidden)("Unblock this account to add it to a circle.");
        if (u.suspended)
            throw (0, api_error_1.forbidden)("This account is suspended.");
        const [{ n }] = (await s.tx.select({ n: (0, drizzle_orm_1.count)() }).from(t.listMember).where((0, drizzle_orm_1.eq)(t.listMember.listId, id)));
        if (Number(n) >= 500)
            throw (0, api_error_1.invalid)("Lists can have up to 500 members.");
        await s.tx.insert(t.listMember).values({ workspaceId: ws, listId: id, userId: u.id }).onConflictDoNothing();
    }
    else {
        await s.tx.delete(t.listMember).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.listMember.workspaceId, ws), (0, drizzle_orm_1.eq)(t.listMember.listId, id), (0, drizzle_orm_1.eq)(t.listMember.userId, u.id)));
    }
    return getList(s, id);
}
async function setListSubscription(s, id, on) {
    const l = await visibleList(s, id);
    if (l.ownerId === s.ctx.actor.id)
        throw (0, api_error_1.invalid)("You own this circle.");
    if (on)
        await s.tx.insert(t.listSubscription).values({ workspaceId: s.ctx.workspace.id, listId: id, userId: s.ctx.actor.id }).onConflictDoNothing();
    else {
        await s.tx.delete(t.listSubscription).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.listSubscription.listId, id), (0, drizzle_orm_1.eq)(t.listSubscription.userId, s.ctx.actor.id)));
        await s.tx.delete(t.listPin).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.listPin.listId, id), (0, drizzle_orm_1.eq)(t.listPin.userId, s.ctx.actor.id)));
    }
    return getList(s, id);
}
async function setListPin(s, id, on) {
    await visibleList(s, id);
    if (on) {
        const [{ n }] = (await s.tx.select({ n: (0, drizzle_orm_1.count)() }).from(t.listPin).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.listPin.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.eq)(t.listPin.userId, s.ctx.actor.id))));
        if (Number(n) >= 5)
            throw (0, api_error_1.invalid)("You can pin up to 5 lists.");
        await s.tx.insert(t.listPin).values({ workspaceId: s.ctx.workspace.id, listId: id, userId: s.ctx.actor.id }).onConflictDoNothing();
    }
    else
        await s.tx.delete(t.listPin).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.listPin.listId, id), (0, drizzle_orm_1.eq)(t.listPin.userId, s.ctx.actor.id)));
    return getList(s, id);
}
const withBio = { columns: { ...graph_1.userColumns, bio: true }, with: graph_1.userWith };
async function listPeople(s, id, kind) {
    await visibleList(s, id);
    const g = await (0, graph_1.loadViewerGraph)(s.tx, s.ctx);
    const rows = kind === "members"
        ? (await s.tx.query.listMember.findMany({ where: (0, drizzle_orm_1.eq)(t.listMember.listId, id), with: { user: withBio }, orderBy: [(0, drizzle_orm_1.desc)(t.listMember.addedAt)] })).map((r) => r.user)
        : (await s.tx.query.listSubscription.findMany({ where: (0, drizzle_orm_1.eq)(t.listSubscription.listId, id), with: { user: withBio }, orderBy: [(0, drizzle_orm_1.desc)(t.listSubscription.createdAt)] })).map((r) => r.user);
    const visible = rows.filter((u) => !u.suspended && !g.blockedBy.has(u.id));
    const rel = await (0, graph_1.relationshipsFor)(s.tx, s.ctx, g, visible.map((u) => u.id));
    return visible.map((u) => ({ user: (0, graph_1.toUserDTO)(u), bio: u.bio, relationship: rel.get(u.id), isSelf: u.id === g.id }));
}
/** Lists a user is a member of (public lists, plus the viewer's own private lists). */
async function listsContaining(s, handle) {
    const u = await byHandle(s, handle);
    if (!u)
        throw (0, api_error_1.notFound)("That account");
    const rows = await listsWhere(s, (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.list.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.sql) `EXISTS (SELECT 1 FROM ${t.listMember} lm WHERE lm."listId" = ${t.list.id} AND lm."userId" = ${u.id})`, (0, drizzle_orm_1.sql) `(${t.list.isPrivate} = false OR ${t.list.ownerId} = ${s.ctx.actor.id})`), newest);
    return listDTOs(s, rows);
}
/** Lists owned by a user (public ones, or all if it's the viewer). */
async function listsOwnedBy(s, handle) {
    const u = await byHandle(s, handle);
    if (!u)
        throw (0, api_error_1.notFound)("That account");
    const rows = await listsWhere(s, (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.list.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.eq)(t.list.ownerId, u.id), u.id === s.ctx.actor.id ? undefined : (0, drizzle_orm_1.eq)(t.list.isPrivate, false)), newest);
    return listDTOs(s, rows);
}
/** For the membership selector: the viewer's own lists and whether `handle` is in each. */
async function membershipFor(s, handle) {
    const u = await byHandle(s, handle);
    if (!u)
        throw (0, api_error_1.notFound)("That account");
    const rows = await listsWhere(s, (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.list.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.eq)(t.list.ownerId, s.ctx.actor.id)), [(0, drizzle_orm_1.asc)(t.list.name)]);
    const members = new Set((await s.tx.select({ listId: t.listMember.listId }).from(t.listMember).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.listMember.userId, u.id), (0, serialize_1.inIds)(t.listMember.listId, rows.map((r) => r.id))))).map((m) => m.listId));
    const dtos = await listDTOs(s, rows);
    return dtos.map((l) => ({ list: l, isMember: members.has(l.id) }));
}
// ================================ Topics ========================================
async function topicDTOs(s, rows) {
    const ids = rows.map((r) => r.id);
    const counts = new Map((await s.tx.select({ k: t.topicFollow.topicId, n: (0, drizzle_orm_1.count)() }).from(t.topicFollow).where((0, serialize_1.inIds)(t.topicFollow.topicId, ids)).groupBy(t.topicFollow.topicId)).map((r) => [r.k, Number(r.n)]));
    const mine = new Set((await s.tx.select({ k: t.topicFollow.topicId }).from(t.topicFollow).where((0, drizzle_orm_1.and)((0, serialize_1.inIds)(t.topicFollow.topicId, ids), (0, drizzle_orm_1.eq)(t.topicFollow.userId, s.ctx.actor.id)))).map((r) => r.k));
    return rows.map((tp) => ({ id: tp.id, slug: tp.slug, name: tp.name, category: tp.category, description: tp.description, following: mine.has(tp.id), followerCount: counts.get(tp.id) ?? 0 }));
}
async function topics(s) {
    const rows = await s.tx.select().from(t.topic).where((0, drizzle_orm_1.eq)(t.topic.workspaceId, s.ctx.workspace.id)).orderBy((0, drizzle_orm_1.asc)(t.topic.name));
    const dto = await topicDTOs(s, rows);
    return { followed: dto.filter((tp) => tp.following), suggested: dto.filter((tp) => !tp.following) };
}
async function getTopic(s, slug) {
    const [tp] = await s.tx.select().from(t.topic).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.topic.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.eq)(t.topic.slug, slug))).limit(1);
    if (!tp)
        throw (0, api_error_1.notFound)("That interest");
    return (await topicDTOs(s, [tp]))[0];
}
async function setTopicFollow(s, slug, on) {
    const tp = await getTopic(s, slug);
    if (on)
        await s.tx.insert(t.topicFollow).values({ workspaceId: s.ctx.workspace.id, topicId: tp.id, userId: s.ctx.actor.id }).onConflictDoNothing();
    else
        await s.tx.delete(t.topicFollow).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.topicFollow.topicId, tp.id), (0, drizzle_orm_1.eq)(t.topicFollow.userId, s.ctx.actor.id)));
    return getTopic(s, slug);
}
async function momentsWhere(s, where, orderBy, limit) {
    let q = s.tx.select().from(t.moment).where(where).orderBy(...orderBy).$dynamic();
    if (limit)
        q = q.limit(limit);
    const rows = await q;
    const owners = new Map((await (0, graph_1.userRows)(s.tx, s.ctx.workspace.id, [...new Set(rows.map((r) => r.ownerId))])).map((u) => [u.id, u]));
    const counts = new Map((await s.tx.select({ k: t.momentItem.momentId, n: (0, drizzle_orm_1.count)() }).from(t.momentItem).where((0, serialize_1.inIds)(t.momentItem.momentId, rows.map((r) => r.id))).groupBy(t.momentItem.momentId)).map((r) => [r.k, Number(r.n)]));
    return rows.map((m) => ({ ...m, owner: owners.get(m.ownerId), items: counts.get(m.id) ?? 0 }));
}
function momentDTO(s, m) {
    return {
        id: m.id,
        title: m.title,
        description: m.description,
        coverUrl: (0, graph_1.mediaUrl)(m.coverMediaId),
        coverMediaId: m.coverMediaId,
        owner: (0, graph_1.toUserDTO)(m.owner),
        publishedAt: m.publishedAt?.toISOString() ?? null,
        createdAt: m.createdAt.toISOString(),
        updatedAt: m.updatedAt.toISOString(),
        itemCount: m.items,
        isOwner: m.ownerId === s.ctx.actor.id,
    };
}
async function moments(s) {
    const ws = s.ctx.workspace.id;
    const me = s.ctx.actor.id;
    const g = await (0, graph_1.loadViewerGraph)(s.tx, s.ctx);
    const mine = await momentsWhere(s, (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.moment.workspaceId, ws), (0, drizzle_orm_1.eq)(t.moment.ownerId, me)), [(0, drizzle_orm_1.desc)(t.moment.updatedAt)]);
    const published = await momentsWhere(s, (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.moment.workspaceId, ws), (0, drizzle_orm_1.isNotNull)(t.moment.publishedAt), (0, drizzle_orm_1.ne)(t.moment.ownerId, me)), [(0, drizzle_orm_1.desc)(t.moment.publishedAt)], 30);
    return {
        mine: mine.map((m) => momentDTO(s, m)),
        discover: published.filter((m) => (0, policy_1.authorAccess)(g, { ...m.owner, isProtected: false }) === "ok").map((m) => momentDTO(s, m)),
    };
}
async function getMoment(s, id) {
    const ws = s.ctx.workspace.id;
    const g = await (0, graph_1.loadViewerGraph)(s.tx, s.ctx);
    const [m] = await momentsWhere(s, (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.moment.workspaceId, ws), (0, drizzle_orm_1.eq)(t.moment.id, id)), []);
    if (!m || (!m.publishedAt && m.ownerId !== s.ctx.actor.id))
        throw (0, api_error_1.notFound)("That story");
    if (m.ownerId !== s.ctx.actor.id && (0, policy_1.authorAccess)(g, { ...m.owner, isProtected: false }) !== "ok")
        throw (0, api_error_1.notFound)("That story");
    const items = await s.tx.select({ postId: t.momentItem.postId }).from(t.momentItem).where((0, drizzle_orm_1.eq)(t.momentItem.momentId, id)).orderBy((0, drizzle_orm_1.asc)(t.momentItem.position));
    // Visibility is re-checked for every post at render time: curation never exposes protected content.
    const map = await (0, serialize_1.serializePosts)(s.tx, s.ctx, g, items.map((i) => i.postId));
    const posts = items.map((i) => map.get(i.postId)).filter(Boolean);
    return { moment: momentDTO(s, m), items: posts.map((p) => ((0, serialize_1.isPost)(p) ? { post: p } : { unavailable: p })), posts: posts.filter(serialize_1.isPost) };
}
async function validateMomentPosts(s, postIds) {
    const g = await (0, graph_1.loadViewerGraph)(s.tx, s.ctx);
    const rows = postIds.length
        ? await s.tx.query.post.findMany({ where: (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.post.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.inArray)(t.post.id, postIds)), with: { author: { columns: graph_1.userColumns, with: graph_1.userWith } } })
        : [];
    if (rows.length !== new Set(postIds).size)
        throw (0, api_error_1.invalid)("Some posts don’t exist.");
    for (const r of rows) {
        if ((0, policy_1.postAccess)(g, r) !== "ok")
            throw (0, api_error_1.invalid)("You can only add posts you can see.");
        if (r.author.isProtected)
            throw (0, api_error_1.invalid)("Posts from protected accounts can’t be added to Moments.");
    }
}
const itemsFor = (s, momentId, postIds) => Array.from(new Set(postIds)).map((postId, position) => ({ workspaceId: s.ctx.workspace.id, momentId, postId, position }));
async function createMoment(s, data) {
    await s.limit(`moment:${s.ctx.actor.id}`, 30, 3600);
    await validateMomentPosts(s, data.postIds);
    await checkMedia(s, data.coverMediaId, "MOMENT", "That cover image isn’t available.");
    const id = (0, posts_1.rid)();
    await s.tx.insert(t.moment).values({ id, workspaceId: s.ctx.workspace.id, ownerId: s.ctx.actor.id, title: data.title, description: data.description, coverMediaId: data.coverMediaId, updatedAt: new Date() });
    const items = itemsFor(s, id, data.postIds);
    if (items.length)
        await s.tx.insert(t.momentItem).values(items);
    return getMoment(s, id);
}
async function ownedMoment(s, id) {
    const [m] = await s.tx.select().from(t.moment).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.moment.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.eq)(t.moment.id, id))).limit(1);
    if (!m || (!m.publishedAt && m.ownerId !== s.ctx.actor.id))
        throw (0, api_error_1.notFound)("That story");
    if (m.ownerId !== s.ctx.actor.id)
        throw (0, api_error_1.forbidden)("Only the creator can edit this story.");
    return m;
}
async function updateMoment(s, id, data) {
    await ownedMoment(s, id);
    await validateMomentPosts(s, data.postIds);
    await checkMedia(s, data.coverMediaId, "MOMENT", "That cover image isn’t available.");
    await s.tx.update(t.moment).set({ title: data.title, description: data.description, coverMediaId: data.coverMediaId, updatedAt: new Date() }).where((0, drizzle_orm_1.eq)(t.moment.id, id));
    await s.tx.delete(t.momentItem).where((0, drizzle_orm_1.eq)(t.momentItem.momentId, id));
    const items = itemsFor(s, id, data.postIds);
    if (items.length)
        await s.tx.insert(t.momentItem).values(items);
    return getMoment(s, id);
}
async function publishMoment(s, id, publish) {
    const m = await ownedMoment(s, id);
    if (publish) {
        const [{ n }] = (await s.tx.select({ n: (0, drizzle_orm_1.count)() }).from(t.momentItem).where((0, drizzle_orm_1.eq)(t.momentItem.momentId, id)));
        if (!Number(n))
            throw (0, api_error_1.invalid)("Add at least one post before publishing.");
    }
    await s.tx.update(t.moment).set({ publishedAt: publish ? (m.publishedAt ?? new Date()) : null, updatedAt: new Date() }).where((0, drizzle_orm_1.eq)(t.moment.id, id));
    return getMoment(s, id);
}
async function deleteMoment(s, id) {
    await ownedMoment(s, id);
    await s.tx.delete(t.moment).where((0, drizzle_orm_1.eq)(t.moment.id, id));
    return { deleted: true };
}
//# sourceMappingURL=collections.js.map