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
exports.likeEscape = void 0;
exports.typing = typing;
exports.listConversations = listConversations;
exports.conversationDTO = conversationDTO;
exports.unreadConversationCount = unreadConversationCount;
exports.listMessages = listMessages;
exports.markRead = markRead;
exports.sendMessage = sendMessage;
exports.isUnique = isUnique;
exports.startConversation = startConversation;
exports.respondToRequest = respondToRequest;
exports.updateConversation = updateConversation;
exports.addMembers = addMembers;
exports.removeMember = removeMember;
exports.leaveConversation = leaveConversation;
exports.hideMessageForMe = hideMessageForMe;
exports.setReaction = setReaction;
exports.sharedMedia = sharedMedia;
exports.searchRecipients = searchRecipients;
exports.assertMember = assertMember;
/**
 * Direct messages. Ported from web/src/server/services/messages.ts; same rules:
 *
 * Acceptance: a new conversation lands in the recipient's inbox if they follow the sender;
 * otherwise it becomes a message request if they accept messages from everyone; if they only
 * accept messages from people they follow, sending is refused. Blocks prevent messaging in both
 * directions. Groups: any active member may add people and rename the group; only admins (the
 * creator) may remove members. Leaving is permanent for that conversation. Deleting a message
 * removes it for the current viewer only. Read receipts show only when both people allow them.
 */
const node_crypto_1 = require("node:crypto");
const drizzle_orm_1 = require("drizzle-orm");
const t = __importStar(require("../db/schema"));
const api_error_1 = require("../common/api-error");
const graph_1 = require("./graph");
const serialize_1 = require("./serialize");
const realtime_1 = require("./realtime");
const queue_1 = require("../push/queue");
const rid = () => (0, node_crypto_1.randomUUID)().replace(/-/g, "");
const notIn = (col, ids) => (ids.length ? (0, drizzle_orm_1.sql) `${col} NOT IN (${drizzle_orm_1.sql.join(ids.map((i) => (0, drizzle_orm_1.sql) `${i}`), (0, drizzle_orm_1.sql) `, `)})` : undefined);
/** Tells the other active participants (ids only) that something changed. */
async function announce(s, conversationId, type, includeSelf = false) {
    const parts = await s.tx.select({ userId: t.participant.userId }).from(t.participant).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.participant.conversationId, conversationId), (0, drizzle_orm_1.isNull)(t.participant.leftAt)));
    const users = parts.map((p) => p.userId).filter((u) => includeSelf || u !== s.ctx.actor.id);
    await (0, realtime_1.publish)({ type, ws: s.ctx.workspace.id, users, conversationId });
}
/** "…is typing": tells the other active members, nothing is stored. */
async function typing(s, conversationId) {
    await s.limit(`typing:${s.ctx.actor.id}`, 60, 60);
    const parts = await s.tx.select({ userId: t.participant.userId }).from(t.participant).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.participant.conversationId, conversationId), (0, drizzle_orm_1.isNull)(t.participant.leftAt)));
    if (!parts.some((p) => p.userId === s.ctx.actor.id))
        throw (0, api_error_1.notFound)("Conversation");
    const users = parts.map((p) => p.userId).filter((u) => u !== s.ctx.actor.id);
    await (0, realtime_1.publish)({ type: "typing", ws: s.ctx.workspace.id, users, conversationId, from: s.ctx.actor.id });
    return { ok: true };
}
async function membership(s, conversationId) {
    const p = await s.tx.query.participant.findFirst({
        where: (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.participant.conversationId, conversationId), (0, drizzle_orm_1.eq)(t.participant.userId, s.ctx.actor.id)),
        with: { conversation: true },
    });
    if (!p || p.workspaceId !== s.ctx.workspace.id || p.leftAt)
        throw (0, api_error_1.notFound)("That conversation");
    return p;
}
/** Messages before this instant are not shown to the participant (removed history, or before joining a group). */
function lowerBound(p, kind) {
    const hidden = p.hiddenBefore ?? new Date(0);
    const joined = kind === "GROUP" ? new Date(p.joinedAt.getTime() - 1) : new Date(0);
    return hidden > joined ? hidden : joined;
}
async function sendRestriction(s, convId, kind) {
    if (kind === "GROUP")
        return null;
    const others = await s.tx.query.participant.findMany({
        where: (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.participant.conversationId, convId), (0, drizzle_orm_1.ne)(t.participant.userId, s.ctx.actor.id)),
        with: { user: true },
    });
    const other = others[0];
    if (!other)
        return null;
    const me = s.ctx.actor.id;
    const [block] = await s.tx
        .select({ blockerId: t.block.blockerId })
        .from(t.block)
        .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.block.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.or)((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.block.blockerId, me), (0, drizzle_orm_1.eq)(t.block.blockedId, other.userId)), (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.block.blockerId, other.userId), (0, drizzle_orm_1.eq)(t.block.blockedId, me)))))
        .limit(1);
    if (block)
        return block.blockerId === me ? "You blocked this account. Unblock to send messages." : "You can’t send messages to this account.";
    if (other.user.suspended)
        return "This account is suspended.";
    if (other.leftAt)
        return "This person deleted the conversation.";
    return null;
}
async function listConversations(s, box) {
    const ws = s.ctx.workspace.id;
    const mine = await s.tx
        .select({ conversationId: t.participant.conversationId, hiddenBefore: t.participant.hiddenBefore, lastMessageAt: t.conversation.lastMessageAt })
        .from(t.participant)
        .innerJoin(t.conversation, (0, drizzle_orm_1.eq)(t.conversation.id, t.participant.conversationId))
        .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.participant.workspaceId, ws), (0, drizzle_orm_1.eq)(t.participant.userId, s.ctx.actor.id), (0, drizzle_orm_1.isNull)(t.participant.leftAt), (0, drizzle_orm_1.eq)(t.participant.status, box === "inbox" ? "ACCEPTED" : "REQUEST")))
        .orderBy((0, drizzle_orm_1.desc)(t.conversation.lastMessageAt))
        .limit(100);
    const visible = mine.filter((p) => !p.hiddenBefore || p.lastMessageAt > p.hiddenBefore);
    const out = [];
    for (const p of visible)
        out.push(await conversationDTO(s, p.conversationId));
    return out;
}
/** Ids of messages in a conversation that this person deleted for themself. */
async function hiddenIn(s, conversationId) {
    const rows = await s.tx
        .select({ messageId: t.messageHidden.messageId })
        .from(t.messageHidden)
        .innerJoin(t.message, (0, drizzle_orm_1.eq)(t.message.id, t.messageHidden.messageId))
        .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.messageHidden.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.eq)(t.messageHidden.userId, s.ctx.actor.id), (0, drizzle_orm_1.eq)(t.message.conversationId, conversationId)));
    return rows.map((r) => r.messageId);
}
async function conversationDTO(s, conversationId) {
    const ws = s.ctx.workspace.id;
    const me = await membership(s, conversationId);
    const conv = me.conversation;
    // The old API listed people in storage order; the admin first, then by joining, is the same in practice and stable.
    const parts = await s.tx.query.participant.findMany({
        where: (0, drizzle_orm_1.eq)(t.participant.conversationId, conversationId),
        with: { user: graph_1.userCard },
        orderBy: [(0, drizzle_orm_1.sql) `${t.participant.role} = 'ADMIN' DESC`, (0, drizzle_orm_1.asc)(t.participant.joinedAt), (0, drizzle_orm_1.asc)(t.participant.userId)],
    });
    const hiddenIds = await hiddenIn(s, conversationId);
    const lower = lowerBound(me, conv.kind);
    const last = await s.tx.query.message.findFirst({
        where: (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.message.workspaceId, ws), (0, drizzle_orm_1.eq)(t.message.conversationId, conversationId), notIn(t.message.id, hiddenIds), (0, drizzle_orm_1.gt)(t.message.createdAt, lower)),
        orderBy: [(0, drizzle_orm_1.desc)(t.message.createdAt)],
        with: { attachments: { columns: { mediaId: true } } },
    });
    const readFrom = me.lastReadAt > lower ? me.lastReadAt : lower;
    const [{ n: unread }] = (await s.tx
        .select({ n: (0, drizzle_orm_1.count)() })
        .from(t.message)
        .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.message.workspaceId, ws), (0, drizzle_orm_1.eq)(t.message.conversationId, conversationId), (0, drizzle_orm_1.ne)(t.message.senderId, s.ctx.actor.id), (0, drizzle_orm_1.gt)(t.message.createdAt, readFrom), notIn(t.message.id, hiddenIds))));
    const prefs = await s.tx
        .select({ userId: t.preferences.userId, showReadReceipts: t.preferences.showReadReceipts })
        .from(t.preferences)
        .where((0, serialize_1.inIds)(t.preferences.userId, parts.map((p) => p.userId)));
    const receipts = new Map(prefs.map((p) => [p.userId, p.showReadReceipts]));
    const viewerAllows = receipts.get(s.ctx.actor.id) ?? true;
    const restriction = await sendRestriction(s, conversationId, conv.kind);
    return {
        id: conv.id,
        kind: conv.kind,
        name: conv.name,
        participants: parts.map((p) => ({ ...(0, graph_1.toUserDTO)(p.user), role: p.role, active: !p.leftAt })),
        lastMessage: last
            ? { id: last.id, text: last.text, senderId: last.senderId, createdAt: last.createdAt.toISOString(), kind: last.kind, hasMedia: last.attachments.length > 0 || !!last.sharedPostId }
            : null,
        unreadCount: me.status === "ACCEPTED" ? Number(unread) : 0,
        muted: me.muted,
        status: me.status,
        viewerRole: me.role,
        viewerActive: !me.leftAt,
        draft: me.draft,
        lastMessageAt: conv.lastMessageAt.toISOString(),
        readBy: viewerAllows
            ? parts
                .filter((p) => p.userId !== s.ctx.actor.id && !p.leftAt && (receipts.get(p.userId) ?? true))
                .map((p) => ({ userId: p.userId, lastReadAt: p.lastReadAt.toISOString() }))
            : [],
        canSend: !restriction,
        sendRestriction: restriction,
    };
}
async function unreadConversationCount(s) {
    const list = await listConversations(s, "inbox");
    return list.filter((c) => c.unreadCount > 0 && !c.muted).length;
}
async function listMessages(s, conversationId, opts) {
    const me = await membership(s, conversationId);
    const ws = s.ctx.workspace.id;
    const hidden = await hiddenIn(s, conversationId);
    const lower = lowerBound(me, me.conversation.kind);
    const PAGE = 30;
    let from = lower;
    if (opts.after)
        from = new Date(Math.max(lower.getTime(), new Date(opts.after).getTime()));
    const conds = [(0, drizzle_orm_1.eq)(t.message.workspaceId, ws), (0, drizzle_orm_1.eq)(t.message.conversationId, conversationId), notIn(t.message.id, hidden), (0, drizzle_orm_1.gt)(t.message.createdAt, from)];
    if (opts.before)
        conds.push((0, drizzle_orm_1.lt)(t.message.createdAt, new Date(opts.before)));
    const rows = await s.tx.query.message.findMany({
        where: (0, drizzle_orm_1.and)(...conds),
        orderBy: [opts.after ? (0, drizzle_orm_1.asc)(t.message.createdAt) : (0, drizzle_orm_1.desc)(t.message.createdAt)],
        limit: PAGE + 1,
        with: {
            sender: graph_1.userCard,
            attachments: { with: { media: { columns: serialize_1.mediaColumns } } },
            reactions: { with: { user: { columns: { handle: true } } } },
        },
    });
    const page = rows.slice(0, PAGE);
    const g = await (0, graph_1.loadViewerGraph)(s.tx, s.ctx);
    const shared = await (0, serialize_1.serializePosts)(s.tx, s.ctx, g, page.map((m) => m.sharedPostId).filter((x) => !!x));
    const items = page.map((m) => ({
        id: m.id,
        clientKey: m.clientKey,
        conversationId,
        sender: (0, graph_1.toUserDTO)(m.sender),
        kind: m.kind,
        text: m.text,
        createdAt: m.createdAt.toISOString(),
        media: m.attachments.map((a) => (0, serialize_1.toMediaDTO)(a.media)),
        sharedPost: m.sharedPostId ? (shared.get(m.sharedPostId) ?? { id: m.sharedPostId, unavailable: "not_found" }) : null,
        reactions: m.reactions.map((r) => ({ emoji: r.emoji, userId: r.userId, handle: r.user.handle })),
    }));
    if (!opts.after)
        items.reverse();
    return { items, hasMore: rows.length > PAGE };
}
const myRow = (s, conversationId) => (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.participant.conversationId, conversationId), (0, drizzle_orm_1.eq)(t.participant.userId, s.ctx.actor.id));
async function markRead(s, conversationId) {
    const me = await membership(s, conversationId);
    if (me.status !== "ACCEPTED")
        return { ok: true };
    await s.tx.update(t.participant).set({ lastReadAt: new Date() }).where(myRow(s, conversationId));
    await announce(s, conversationId, "read");
    return { ok: true };
}
async function attachMedia(tx, s, messageId, mediaIds) {
    for (const mid of mediaIds) {
        const m = await tx.query.mediaAsset.findFirst({
            where: (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.mediaAsset.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.eq)(t.mediaAsset.id, mid)),
            with: { postLinks: { columns: { postId: true } }, messageLinks: { columns: { messageId: true } } },
        });
        if (!m || m.ownerId !== s.ctx.actor.id)
            throw (0, api_error_1.invalid)("That attachment isn’t available.");
        if (m.scope !== "MESSAGE")
            throw (0, api_error_1.invalid)("That file can’t be sent in a message.");
        if (m.status !== "READY")
            throw (0, api_error_1.invalid)("The attachment is still processing.");
        if (m.postLinks.length || m.messageLinks.length)
            throw (0, api_error_1.invalid)("That attachment was already sent.");
        await tx.insert(t.messageAttachment).values({ workspaceId: s.ctx.workspace.id, messageId, mediaId: mid });
    }
}
const byClientKey = (s, clientKey) => s.tx.query.message.findFirst({ where: (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.message.senderId, s.ctx.actor.id), (0, drizzle_orm_1.eq)(t.message.clientKey, clientKey)) });
async function sendMessage(s, conversationId, input) {
    await s.limit(`dm:${s.ctx.actor.id}`, 120, 600, "You’re sending messages too quickly.");
    const ws = s.ctx.workspace.id;
    // Idempotency: a retry with the same client key returns the stored message.
    const existing = await byClientKey(s, input.clientKey);
    if (existing) {
        if (existing.conversationId !== conversationId)
            throw (0, api_error_1.invalid)("Duplicate message key.");
        return (await messageById(s, existing.id));
    }
    const me = await membership(s, conversationId);
    if (!input.text.trim() && !input.mediaIds.length && !input.sharedPostId)
        throw (0, api_error_1.invalid)("Write a message or attach something.");
    const restriction = await sendRestriction(s, conversationId, me.conversation.kind);
    if (restriction)
        throw (0, api_error_1.forbidden)(restriction);
    if (input.sharedPostId) {
        const g = await (0, graph_1.loadViewerGraph)(s.tx, s.ctx);
        const map = await (0, serialize_1.serializePosts)(s.tx, s.ctx, g, [input.sharedPostId]);
        const p = map.get(input.sharedPostId);
        if (!p || "unavailable" in p)
            throw (0, api_error_1.invalid)("That post can’t be shared.");
    }
    const id = rid();
    try {
        await s.tx.transaction(async (tx) => {
            const now = new Date();
            await tx.insert(t.message).values({ id, workspaceId: ws, conversationId, senderId: s.ctx.actor.id, text: input.text, sharedPostId: input.sharedPostId, clientKey: input.clientKey, createdAt: now });
            await attachMedia(tx, s, id, input.mediaIds);
            await tx.update(t.conversation).set({ lastMessageAt: now }).where((0, drizzle_orm_1.eq)(t.conversation.id, conversationId));
            // Sending implies the sender accepted (e.g. replying to a request) and has read up to now.
            await tx.update(t.participant).set({ status: "ACCEPTED", lastReadAt: now, draft: "" }).where(myRow(s, conversationId));
            // Push to the others who accepted this conversation and haven't muted it (push/deliver.ts
            // checks again when sending, and skips anyone who has read it by then). Requests never push.
            const others = await tx
                .select({ userId: t.participant.userId })
                .from(t.participant)
                .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.participant.conversationId, conversationId), (0, drizzle_orm_1.ne)(t.participant.userId, s.ctx.actor.id), (0, drizzle_orm_1.isNull)(t.participant.leftAt), (0, drizzle_orm_1.eq)(t.participant.status, "ACCEPTED"), (0, drizzle_orm_1.eq)(t.participant.muted, false)));
            for (const o of others)
                await (0, queue_1.queuePush)(tx, { workspaceId: ws, userId: o.userId, category: "messages", conversationId }, now.getTime());
        });
        await announce(s, conversationId, "message");
    }
    catch (e) {
        if (isUnique(e)) {
            const again = await byClientKey(s, input.clientKey);
            if (again)
                return (await messageById(s, again.id));
        }
        throw e;
    }
    return (await messageById(s, id));
}
/** Postgres unique violation (possibly wrapped by Drizzle). */
function isUnique(e) {
    for (let x = e, i = 0; x && i < 5; x = x.cause, i++)
        if (x.code === "23505")
            return true;
    return false;
}
async function messageById(s, id) {
    const m = await s.tx.query.message.findFirst({ where: (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.message.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.eq)(t.message.id, id)), columns: { conversationId: true, createdAt: true } });
    if (!m)
        return null;
    const { items } = await listMessages(s, m.conversationId, { after: new Date(m.createdAt.getTime() - 1).toISOString() });
    return items.find((x) => x.id === id) ?? null;
}
const systemMessage = (s, conversationId, text) => ({
    id: rid(),
    workspaceId: s.ctx.workspace.id,
    conversationId,
    senderId: s.ctx.actor.id,
    kind: "SYSTEM",
    text,
    clientKey: `sys-${rid()}`,
});
/** Start (or reuse) a conversation with one or more recipients. */
async function startConversation(s, handles, name) {
    const ws = s.ctx.workspace.id;
    const me = s.ctx.actor.id;
    const uniq = Array.from(new Set(handles.map((h) => h.toLowerCase())));
    if (!uniq.length)
        throw (0, api_error_1.invalid)("Choose at least one person.");
    if (uniq.length > 49)
        throw (0, api_error_1.invalid)("Groups can have up to 50 people.");
    const users = await s.tx.select().from(t.user).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.user.workspaceId, ws), (0, drizzle_orm_1.inArray)(t.user.handleLower, uniq)));
    if (users.length !== uniq.length)
        throw (0, api_error_1.invalid)("Some of those accounts don’t exist.");
    const recipients = users.filter((u) => u.id !== me);
    if (!recipients.length)
        throw (0, api_error_1.invalid)("Choose someone other than yourself.");
    const rIds = recipients.map((r) => r.id);
    const blocks = await s.tx
        .select({ blockerId: t.block.blockerId })
        .from(t.block)
        .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.block.workspaceId, ws), (0, drizzle_orm_1.or)((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.block.blockerId, me), (0, drizzle_orm_1.inArray)(t.block.blockedId, rIds)), (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.block.blockedId, me), (0, drizzle_orm_1.inArray)(t.block.blockerId, rIds)))));
    if (blocks.length)
        throw (0, api_error_1.forbidden)("You can’t message one of these accounts.");
    if (recipients.some((r) => r.suspended))
        throw (0, api_error_1.forbidden)("One of these accounts is suspended.");
    // Who follows me (decides inbox vs request).
    const followsMe = new Set((await s.tx.select({ id: t.follow.followerId }).from(t.follow).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.follow.workspaceId, ws), (0, drizzle_orm_1.eq)(t.follow.followeeId, me), (0, drizzle_orm_1.inArray)(t.follow.followerId, rIds)))).map((f) => f.id));
    for (const r of recipients) {
        if (!followsMe.has(r.id) && r.dmPolicy === "FOLLOWING")
            throw (0, api_error_1.forbidden)(`@${r.handle} only accepts messages from people they follow.`);
    }
    if (recipients.length === 1) {
        const other = recipients[0];
        const directKey = [me, other.id].sort().join(":");
        const findDirect = () => s.tx.query.conversation.findFirst({ where: (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.conversation.workspaceId, ws), (0, drizzle_orm_1.eq)(t.conversation.directKey, directKey)) });
        const existing = await findDirect();
        if (existing) {
            // Rejoin if the viewer had removed it.
            await s.tx.update(t.participant).set({ leftAt: null, status: "ACCEPTED" }).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.participant.conversationId, existing.id), (0, drizzle_orm_1.eq)(t.participant.userId, me)));
            return conversationDTO(s, existing.id);
        }
        const cid = rid();
        try {
            await s.tx.transaction(async (tx) => {
                await tx.insert(t.conversation).values({ id: cid, workspaceId: ws, kind: "DIRECT", directKey, createdById: me });
                await tx.insert(t.participant).values([
                    { workspaceId: ws, conversationId: cid, userId: me, role: "ADMIN", status: "ACCEPTED" },
                    { workspaceId: ws, conversationId: cid, userId: other.id, role: "MEMBER", status: followsMe.has(other.id) ? "ACCEPTED" : "REQUEST", lastReadAt: new Date(0) },
                ]);
            });
        }
        catch (e) {
            if (isUnique(e)) {
                const again = await findDirect();
                if (again)
                    return conversationDTO(s, again.id);
            }
            throw e;
        }
        await announce(s, cid, "conversation");
        return conversationDTO(s, cid);
    }
    const cid = rid();
    await s.tx.transaction(async (tx) => {
        await tx.insert(t.conversation).values({ id: cid, workspaceId: ws, kind: "GROUP", name: name?.trim() || null, createdById: me });
        await tx.insert(t.participant).values([
            { workspaceId: ws, conversationId: cid, userId: me, role: "ADMIN", status: "ACCEPTED" },
            ...recipients.map((r) => ({
                workspaceId: ws,
                conversationId: cid,
                userId: r.id,
                role: "MEMBER",
                status: followsMe.has(r.id) ? "ACCEPTED" : "REQUEST",
                lastReadAt: new Date(0),
            })),
        ]);
        await tx.insert(t.message).values(systemMessage(s, cid, "created the group"));
    });
    await announce(s, cid, "message");
    return conversationDTO(s, cid);
}
async function respondToRequest(s, conversationId, action) {
    const me = await membership(s, conversationId);
    if (me.status !== "REQUEST")
        throw (0, api_error_1.invalid)("This isn’t a message request.");
    if (action === "accept")
        await s.tx.update(t.participant).set({ status: "ACCEPTED", lastReadAt: new Date() }).where(myRow(s, conversationId));
    else
        await s.tx.update(t.participant).set({ hiddenBefore: new Date() }).where(myRow(s, conversationId));
    return { ok: true };
}
async function updateConversation(s, conversationId, patch) {
    const me = await membership(s, conversationId);
    if (patch.name !== undefined) {
        if (me.conversation.kind !== "GROUP")
            throw (0, api_error_1.invalid)("Only groups have names.");
        const name = patch.name?.trim() || null;
        if (name && Array.from(name).length > 50)
            throw (0, api_error_1.invalid)("Group names are limited to 50 characters.");
        await s.tx.update(t.conversation).set({ name }).where((0, drizzle_orm_1.eq)(t.conversation.id, conversationId));
        await s.tx.insert(t.message).values(systemMessage(s, conversationId, name ? `renamed the group to “${name}”` : "removed the group name"));
        await announce(s, conversationId, "message");
    }
    if (patch.muted !== undefined || patch.draft !== undefined) {
        await s.tx
            .update(t.participant)
            .set({ ...(patch.muted !== undefined ? { muted: patch.muted } : {}), ...(patch.draft !== undefined ? { draft: patch.draft.slice(0, 10000) } : {}) })
            .where(myRow(s, conversationId));
    }
    return conversationDTO(s, conversationId);
}
async function addMembers(s, conversationId, handles) {
    const me = await membership(s, conversationId);
    if (me.conversation.kind !== "GROUP")
        throw (0, api_error_1.invalid)("People can only be added to groups.");
    const ws = s.ctx.workspace.id;
    const users = await s.tx
        .select()
        .from(t.user)
        .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.user.workspaceId, ws), (0, serialize_1.inIds)(t.user.handleLower, handles.map((h) => h.toLowerCase())), (0, drizzle_orm_1.eq)(t.user.suspended, false)));
    const [{ n }] = (await s.tx.select({ n: (0, drizzle_orm_1.count)() }).from(t.participant).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.participant.conversationId, conversationId), (0, drizzle_orm_1.isNull)(t.participant.leftAt))));
    if (Number(n) + users.length > 50)
        throw (0, api_error_1.invalid)("Groups can have up to 50 people.");
    const ids = users.map((u) => u.id);
    const blocks = await s.tx
        .select({ blockerId: t.block.blockerId })
        .from(t.block)
        .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.block.workspaceId, ws), (0, drizzle_orm_1.or)((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.block.blockerId, s.ctx.actor.id), (0, serialize_1.inIds)(t.block.blockedId, ids)), (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.block.blockedId, s.ctx.actor.id), (0, serialize_1.inIds)(t.block.blockerId, ids)))));
    if (blocks.length)
        throw (0, api_error_1.forbidden)("You can’t add one of these accounts.");
    for (const u of users) {
        const row = (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.participant.conversationId, conversationId), (0, drizzle_orm_1.eq)(t.participant.userId, u.id));
        const [existing] = await s.tx.select().from(t.participant).where(row).limit(1);
        if (existing && !existing.leftAt)
            continue;
        if (existing)
            await s.tx.update(t.participant).set({ leftAt: null, joinedAt: new Date(), status: "ACCEPTED", role: "MEMBER" }).where(row);
        else
            await s.tx.insert(t.participant).values({ workspaceId: ws, conversationId, userId: u.id, role: "MEMBER", status: "ACCEPTED", lastReadAt: new Date(0) });
        await s.tx.insert(t.message).values(systemMessage(s, conversationId, `added @${u.handle}`));
        await announce(s, conversationId, "message");
    }
    return conversationDTO(s, conversationId);
}
async function removeMember(s, conversationId, handle) {
    const me = await membership(s, conversationId);
    if (me.conversation.kind !== "GROUP")
        throw (0, api_error_1.invalid)("Not a group.");
    if (me.role !== "ADMIN")
        throw (0, api_error_1.forbidden)("Only the group admin can remove people.");
    const [u] = await s.tx.select().from(t.user).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.user.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.eq)(t.user.handleLower, handle.toLowerCase()))).limit(1);
    if (!u || u.id === s.ctx.actor.id)
        throw (0, api_error_1.invalid)("Choose another member.");
    await s.tx.update(t.participant).set({ leftAt: new Date() }).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.participant.conversationId, conversationId), (0, drizzle_orm_1.eq)(t.participant.userId, u.id), (0, drizzle_orm_1.isNull)(t.participant.leftAt)));
    await s.tx.insert(t.message).values(systemMessage(s, conversationId, `removed @${u.handle}`));
    await announce(s, conversationId, "message");
    await (0, realtime_1.publish)({ type: "conversation", ws: s.ctx.workspace.id, users: [u.id], conversationId });
    return conversationDTO(s, conversationId);
}
/** Group: leave (others are told). Direct: remove from the viewer's inbox only. */
async function leaveConversation(s, conversationId) {
    const me = await membership(s, conversationId);
    if (me.conversation.kind === "GROUP") {
        await s.tx.insert(t.message).values(systemMessage(s, conversationId, "left the group"));
        // Hand admin to the longest-standing remaining member if the admin leaves: before leaving,
        // while the database still counts this person as in the group.
        if (me.role === "ADMIN") {
            const [next] = await s.tx
                .select({ userId: t.participant.userId })
                .from(t.participant)
                .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.participant.conversationId, conversationId), (0, drizzle_orm_1.isNull)(t.participant.leftAt), (0, drizzle_orm_1.ne)(t.participant.userId, s.ctx.actor.id)))
                .orderBy((0, drizzle_orm_1.asc)(t.participant.joinedAt))
                .limit(1);
            if (next)
                await s.tx.update(t.participant).set({ role: "ADMIN" }).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.participant.conversationId, conversationId), (0, drizzle_orm_1.eq)(t.participant.userId, next.userId)));
        }
        await s.tx.update(t.participant).set({ leftAt: new Date() }).where(myRow(s, conversationId));
        await announce(s, conversationId, "message");
    }
    else {
        await s.tx.update(t.participant).set({ hiddenBefore: new Date() }).where(myRow(s, conversationId));
    }
    return { ok: true };
}
async function findMessage(s, messageId) {
    const [m] = await s.tx.select().from(t.message).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.message.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.eq)(t.message.id, messageId))).limit(1);
    if (!m)
        throw (0, api_error_1.notFound)("That message");
    return m;
}
async function hideMessageForMe(s, messageId) {
    const m = await findMessage(s, messageId);
    await membership(s, m.conversationId);
    await s.tx.insert(t.messageHidden).values({ workspaceId: s.ctx.workspace.id, messageId, userId: s.ctx.actor.id }).onConflictDoNothing();
    return { ok: true };
}
async function setReaction(s, messageId, emoji) {
    const m = await findMessage(s, messageId);
    await membership(s, m.conversationId);
    const allowed = ["😂", "😲", "😢", "❤️", "🔥", "👍", "👎"];
    if (emoji && !allowed.includes(emoji))
        throw (0, api_error_1.invalid)("Unsupported reaction.");
    if (!emoji)
        await s.tx.delete(t.messageReaction).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.messageReaction.messageId, messageId), (0, drizzle_orm_1.eq)(t.messageReaction.userId, s.ctx.actor.id)));
    else
        await s.tx
            .insert(t.messageReaction)
            .values({ workspaceId: s.ctx.workspace.id, messageId, userId: s.ctx.actor.id, emoji })
            .onConflictDoUpdate({ target: [t.messageReaction.messageId, t.messageReaction.userId], set: { emoji } });
    await announce(s, m.conversationId, "conversation");
    return (await messageById(s, messageId));
}
async function sharedMedia(s, conversationId) {
    const me = await membership(s, conversationId);
    const rows = await s.tx
        .select({ m: t.mediaAsset })
        .from(t.messageAttachment)
        .innerJoin(t.message, (0, drizzle_orm_1.eq)(t.message.id, t.messageAttachment.messageId))
        .innerJoin(t.mediaAsset, (0, drizzle_orm_1.eq)(t.mediaAsset.id, t.messageAttachment.mediaId))
        .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.messageAttachment.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.eq)(t.message.conversationId, conversationId), (0, drizzle_orm_1.gt)(t.message.createdAt, me.hiddenBefore ?? new Date(0)), (0, drizzle_orm_1.sql) `NOT EXISTS (SELECT 1 FROM ${t.messageHidden} h WHERE h."messageId" = ${t.message.id} AND h."userId" = ${s.ctx.actor.id})`))
        .orderBy((0, drizzle_orm_1.desc)(t.message.createdAt))
        .limit(60);
    return rows.map((r) => (0, serialize_1.toMediaDTO)(r.m));
}
async function searchRecipients(s, q) {
    const ws = s.ctx.workspace.id;
    const g = await (0, graph_1.loadViewerGraph)(s.tx, s.ctx);
    const term = q.replace(/^@/, "").trim().toLowerCase();
    const users = await s.tx.query.user.findMany({
        where: (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.user.workspaceId, ws), (0, drizzle_orm_1.eq)(t.user.suspended, false), (0, drizzle_orm_1.ne)(t.user.id, s.ctx.actor.id), term ? (0, drizzle_orm_1.or)((0, drizzle_orm_1.sql) `${t.user.handleLower} LIKE ${`%${(0, exports.likeEscape)(term)}%`}`, (0, drizzle_orm_1.ilike)(t.user.displayName, `%${(0, exports.likeEscape)(term)}%`)) : (0, serialize_1.inIds)(t.user.id, [...g.following])),
        columns: { ...graph_1.userColumns, dmPolicy: true },
        with: graph_1.userWith,
        // The old API took any 20 (no order); the first 20 by username are stable.
        orderBy: [(0, drizzle_orm_1.asc)(t.user.handleLower)],
        limit: 20,
    });
    return users
        .filter((u) => !g.blockedBy.has(u.id))
        .map((u) => ({
        user: (0, graph_1.toUserDTO)(u),
        canMessage: !g.blocking.has(u.id) && (u.dmPolicy === "EVERYONE" || g.followers.has(u.id)),
        reason: g.blocking.has(u.id) ? "You blocked this account" : u.dmPolicy === "FOLLOWING" && !g.followers.has(u.id) ? "Only accepts messages from people they follow" : null,
    }));
}
/** Prisma's `contains` escapes LIKE wildcards; so do we. */
const likeEscape = (s) => s.replace(/[\\%_]/g, (c) => `\\${c}`);
exports.likeEscape = likeEscape;
function assertMember(s, conversationId) {
    return membership(s, conversationId)
        .then(() => true)
        .catch(() => {
        throw new api_error_1.ApiError("NOT_FOUND", "That conversation doesn’t exist.");
    });
}
//# sourceMappingURL=messages.js.map