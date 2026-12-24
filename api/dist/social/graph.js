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
exports.userCard = exports.userWith = exports.userColumns = void 0;
exports.loadViewerGraph = loadViewerGraph;
exports.userRows = userRows;
exports.mediaUrl = mediaUrl;
exports.toUserDTO = toUserDTO;
exports.relationshipsFor = relationshipsFor;
/**
 * The viewer's social graph, user cards and relationships. Ported from
 * web/src/server/services/graph.ts; same results, Drizzle instead of Prisma.
 */
const drizzle_orm_1 = require("drizzle-orm");
const t = __importStar(require("../db/schema"));
/** Loads the viewer's social graph once per request. */
async function loadViewerGraph(db, ctx) {
    const ws = ctx.workspace.id;
    const me = ctx.actor.id;
    const now = new Date();
    const [following, followers, blocking, blockedBy, muting, requested, words, topics] = await Promise.all([
        db.select({ id: t.follow.followeeId }).from(t.follow).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.follow.workspaceId, ws), (0, drizzle_orm_1.eq)(t.follow.followerId, me))),
        db.select({ id: t.follow.followerId }).from(t.follow).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.follow.workspaceId, ws), (0, drizzle_orm_1.eq)(t.follow.followeeId, me))),
        db.select({ id: t.block.blockedId }).from(t.block).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.block.workspaceId, ws), (0, drizzle_orm_1.eq)(t.block.blockerId, me))),
        db.select({ id: t.block.blockerId }).from(t.block).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.block.workspaceId, ws), (0, drizzle_orm_1.eq)(t.block.blockedId, me))),
        db.select({ id: t.mute.mutedId }).from(t.mute).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.mute.workspaceId, ws), (0, drizzle_orm_1.eq)(t.mute.muterId, me))),
        db.select({ id: t.followRequest.targetId }).from(t.followRequest).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.followRequest.workspaceId, ws), (0, drizzle_orm_1.eq)(t.followRequest.requesterId, me))),
        db
            .select({ phraseLower: t.mutedWord.phraseLower, inHome: t.mutedWord.inHome, inNotifications: t.mutedWord.inNotifications })
            .from(t.mutedWord)
            .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.mutedWord.workspaceId, ws), (0, drizzle_orm_1.eq)(t.mutedWord.userId, me), (0, drizzle_orm_1.or)((0, drizzle_orm_1.isNull)(t.mutedWord.expiresAt), (0, drizzle_orm_1.gt)(t.mutedWord.expiresAt, now)))),
        db.select({ id: t.topicFollow.topicId }).from(t.topicFollow).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.topicFollow.workspaceId, ws), (0, drizzle_orm_1.eq)(t.topicFollow.userId, me))),
    ]);
    const ids = (rows) => new Set(rows.map((r) => r.id));
    return {
        id: me,
        following: ids(following),
        followers: ids(followers),
        blocking: ids(blocking),
        blockedBy: ids(blockedBy),
        muting: ids(muting),
        requested: ids(requested),
        mutedWords: words,
        topicIds: ids(topics),
    };
}
/** The columns of a user card (the old `userSelect`), for db.query … { columns, with }. */
exports.userColumns = {
    id: true,
    handle: true,
    displayName: true,
    avatarMediaId: true,
    isProtected: true,
    demoTeamBadge: true,
    suspended: true,
};
exports.userWith = { officialInstitution: { columns: { slug: true, name: true, status: true } } };
/** { columns, with } for a user card. */
exports.userCard = { columns: exports.userColumns, with: exports.userWith };
/** User cards by id, in one query (the old `findMany({ select: userSelect })`). */
async function userRows(db, ws, ids) {
    if (!ids.length)
        return [];
    return db.query.user.findMany({ where: (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.user.workspaceId, ws), (0, drizzle_orm_1.inArray)(t.user.id, ids)), ...exports.userCard });
}
function mediaUrl(id, variant) {
    if (!id)
        return null;
    return `/v1/media/${id}${variant ? `?v=${variant}` : ""}`;
}
function toUserDTO(u) {
    return {
        id: u.id,
        handle: u.handle,
        displayName: u.displayName,
        avatarUrl: mediaUrl(u.avatarMediaId),
        isProtected: u.isProtected,
        demoTeamBadge: u.demoTeamBadge,
        // Read from the current status, so a suspended or revoked institution loses its badge at once.
        institution: u.officialInstitution?.status === "VERIFIED" ? { slug: u.officialInstitution.slug, name: u.officialInstitution.name } : null,
    };
}
async function relationshipsFor(db, ctx, g, ids) {
    const out = new Map();
    if (!ids.length)
        return out;
    const ws = ctx.workspace.id;
    const [notifyRows, incoming] = await Promise.all([
        db
            .select({ id: t.follow.followeeId })
            .from(t.follow)
            .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.follow.workspaceId, ws), (0, drizzle_orm_1.eq)(t.follow.followerId, g.id), (0, drizzle_orm_1.inArray)(t.follow.followeeId, ids), (0, drizzle_orm_1.eq)(t.follow.notify, true))),
        db
            .select({ id: t.followRequest.requesterId })
            .from(t.followRequest)
            .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.followRequest.workspaceId, ws), (0, drizzle_orm_1.eq)(t.followRequest.targetId, g.id), (0, drizzle_orm_1.inArray)(t.followRequest.requesterId, ids))),
    ]);
    const notify = new Set(notifyRows.map((r) => r.id));
    const inc = new Set(incoming.map((r) => r.id));
    for (const id of ids) {
        out.set(id, {
            following: g.following.has(id),
            followedBy: g.followers.has(id),
            requested: g.requested.has(id),
            incomingRequest: inc.has(id),
            blocking: g.blocking.has(id),
            blockedBy: g.blockedBy.has(id),
            muting: g.muting.has(id),
            notify: notify.has(id),
        });
    }
    return out;
}
//# sourceMappingURL=graph.js.map