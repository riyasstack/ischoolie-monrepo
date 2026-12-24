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
exports.dedupeKeys = void 0;
exports.notify = notify;
exports.retractNotification = retractNotification;
exports.listNotifications = listNotifications;
exports.unreadNotificationCount = unreadNotificationCount;
exports.hasNewVisibleNotification = hasNewVisibleNotification;
exports.markNotificationsRead = markNotificationsRead;
/**
 * In-app notifications. Ported from web/src/server/services/notifications.ts: respects the
 * recipient's per-type preference when created, never notifies across a block, and is idempotent
 * via the dedupe key. Lists group likes/reposts by post and follows by day.
 */
const drizzle_orm_1 = require("drizzle-orm");
const t = __importStar(require("../db/schema"));
const policy_1 = require("./policy");
const graph_1 = require("./graph");
const serialize_1 = require("./serialize");
const realtime_1 = require("./realtime");
const queue_1 = require("../push/queue");
const rules_1 = require("../push/rules");
/** Dedupe keys: one notification per (event, actor, target), so retries never duplicate. */
exports.dedupeKeys = {
    like: (actor, post) => `like:${actor}:${post}`,
    repost: (actor, post) => `repost:${actor}:${post}`,
    reply: (post, recipient) => `reply:${post}:${recipient}`,
    mention: (post, recipient) => `mention:${post}:${recipient}`,
    quote: (post) => `quote:${post}`,
    follow: (actor, recipient) => `follow:${actor}:${recipient}`,
    followRequest: (actor, recipient) => `freq:${actor}:${recipient}`,
    followAccepted: (actor, recipient) => `facc:${actor}:${recipient}`,
    subscribed: (post, recipient) => `sub:${post}:${recipient}`,
};
const PREF_FOR = {
    LIKE: "notifyLikes",
    REPOST: "notifyReposts",
    REPLY: "notifyReplies",
    MENTION: "notifyMentions",
    FOLLOW: "notifyFollows",
    QUOTE: "notifyQuotes",
};
/** Records an in-app notification for someone else (see the policy notes above). */
async function notify(db, ws, n) {
    if (n.recipientId === n.actorId)
        return;
    const [prefs] = await db.select().from(t.preferences).where((0, drizzle_orm_1.eq)(t.preferences.userId, n.recipientId)).limit(1);
    const [block] = await db
        .select({ blockerId: t.block.blockerId })
        .from(t.block)
        .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.block.workspaceId, ws), (0, drizzle_orm_1.or)((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.block.blockerId, n.recipientId), (0, drizzle_orm_1.eq)(t.block.blockedId, n.actorId)), (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.block.blockerId, n.actorId), (0, drizzle_orm_1.eq)(t.block.blockedId, n.recipientId)))))
        .limit(1);
    if (block)
        return;
    const pref = PREF_FOR[n.type];
    if (pref && prefs && prefs[pref] === false)
        return;
    // No RETURNING: the row is the recipient's, so the person acting can create it but not read it back.
    const created = await db
        .insert(t.notification)
        .values({ id: newNotificationId(), workspaceId: ws, recipientId: n.recipientId, actorId: n.actorId, type: n.type, postId: n.postId ?? null, dedupeKey: n.dedupeKey })
        .onConflictDoNothing();
    // Only announce genuinely new events (retries hit the dedupe key and create nothing).
    if (created.rowCount) {
        await (0, realtime_1.publish)({ type: "notification", ws, users: [n.recipientId] });
        await (0, queue_1.queuePush)(db, { workspaceId: ws, userId: n.recipientId, category: (0, rules_1.categoryOf)(n.type) });
    }
}
const newNotificationId = () => crypto.randomUUID().replace(/-/g, "");
/**
 * Takes back a notification this person's action caused (an unlike, an unfollow). The row is the
 * recipient's, so a database function does it: only notifications whose actor is the person asking.
 */
async function retractNotification(db, _ws, dedupeKey) {
    await db.execute((0, drizzle_orm_1.sql) `SELECT rls.retract_notification(${dedupeKey})`);
}
const GROUPABLE = new Set(["LIKE", "REPOST", "FOLLOW"]);
async function visibleRows(s, g, where) {
    const ws = s.ctx.workspace.id;
    const [prefs] = await s.tx.select().from(t.preferences).where((0, drizzle_orm_1.eq)(t.preferences.userId, s.ctx.actor.id)).limit(1);
    const rows = await s.tx.query.notification.findMany({
        where: (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.notification.workspaceId, ws), (0, drizzle_orm_1.eq)(t.notification.recipientId, s.ctx.actor.id), where.mentions ? (0, drizzle_orm_1.inArray)(t.notification.type, ["MENTION", "REPLY"]) : undefined, where.before ? (0, drizzle_orm_1.lt)(t.notification.createdAt, where.before) : undefined, where.unreadOnly ? (0, drizzle_orm_1.isNull)(t.notification.readAt) : undefined, where.kinds ? (0, drizzle_orm_1.inArray)(t.notification.type, where.kinds) : undefined, where.since ? (0, drizzle_orm_1.gte)(t.notification.createdAt, where.since) : undefined),
        orderBy: [(0, drizzle_orm_1.desc)(t.notification.createdAt), (0, drizzle_orm_1.desc)(t.notification.id)],
        limit: where.take,
        with: {
            actor: graph_1.userCard,
            post: { columns: { textLower: true, deletedAt: true, authorId: true } },
        },
    });
    return {
        fetched: rows.length,
        last: rows.at(-1)?.createdAt ?? null,
        rows: rows.filter((r) => {
            // Access and safeguarding notices aren't social: mutes, blocks and filters don't hide them.
            if (r.type === "INSTITUTION")
                return true;
            if (r.actor.suspended)
                return false;
            if ((0, policy_1.filteredFromNotifications)(g, r.actorId, r.post?.textLower ?? null))
                return false;
            if (prefs?.filterNotFollowing && !g.following.has(r.actorId))
                return false;
            if (prefs?.filterNoAvatar && !r.actor.avatarMediaId)
                return false;
            return true;
        }),
    };
}
async function listNotifications(s, opts) {
    const g = await (0, graph_1.loadViewerGraph)(s.tx, s.ctx);
    const before = opts.cursor ? new Date(opts.cursor) : undefined;
    const PAGE = 60;
    const { rows, fetched, last } = await visibleRows(s, g, { mentions: opts.tab === "mentions", before, take: PAGE });
    const groups = [];
    const index = new Map();
    for (const r of rows) {
        const day = r.createdAt.toISOString().slice(0, 10);
        const gk = GROUPABLE.has(r.type) ? `${r.type}:${r.postId ?? day}` : `${r.type}:${r.id}`;
        let grp = index.get(gk);
        if (!grp) {
            grp = {
                key: gk,
                type: r.type,
                actors: [],
                actorCount: 0,
                postId: r.postId,
                post: null,
                createdAt: r.createdAt.toISOString(),
                unread: false,
                ids: [],
                notice: r.type === "INSTITUTION" ? { text: r.text ?? "", href: r.href ?? "/workspace" } : null,
            };
            index.set(gk, grp);
            groups.push(grp);
        }
        grp.ids.push(r.id);
        if (!r.readAt)
            grp.unread = true;
        // Institution notices come from the institution or iSchoolie, not from whoever clicked.
        if (r.type !== "INSTITUTION" && !grp.actors.some((a) => a.id === r.actorId)) {
            grp.actorCount++;
            if (grp.actors.length < 8)
                grp.actors.push((0, graph_1.toUserDTO)(r.actor));
        }
    }
    const postIds = groups.map((x) => x.postId).filter((x) => !!x);
    const posts = await (0, serialize_1.serializePosts)(s.tx, s.ctx, g, postIds);
    for (const grp of groups)
        if (grp.postId)
            grp.post = posts.get(grp.postId) ?? { id: grp.postId, unavailable: "not_found" };
    return { items: groups, nextCursor: fetched === PAGE && last ? last.toISOString() : null };
}
async function unreadNotificationCount(s, g) {
    const graph = g ?? (await (0, graph_1.loadViewerGraph)(s.tx, s.ctx));
    const { rows } = await visibleRows(s, graph, { take: 100, unreadOnly: true });
    return rows.length;
}
/**
 * Whether this person has an unread alert of these kinds, created since `since`, that their own
 * Alerts would show (mutes, muted words, filters and blocks applied). Push sends only if so.
 */
async function hasNewVisibleNotification(s, kinds, since) {
    const g = await (0, graph_1.loadViewerGraph)(s.tx, s.ctx);
    const { rows } = await visibleRows(s, g, { take: 20, unreadOnly: true, kinds, since });
    return rows.length > 0;
}
async function markNotificationsRead(s, upTo) {
    await s.tx
        .update(t.notification)
        .set({ readAt: new Date() })
        .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.notification.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.eq)(t.notification.recipientId, s.ctx.actor.id), (0, drizzle_orm_1.isNull)(t.notification.readAt), upTo ? (0, drizzle_orm_1.lte)(t.notification.createdAt, new Date(upTo)) : undefined));
}
//# sourceMappingURL=notifications.js.map