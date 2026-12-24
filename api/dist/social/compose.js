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
exports.listDrafts = listDrafts;
exports.saveDraft = saveDraft;
exports.deleteDraft = deleteDraft;
exports.listScheduled = listScheduled;
exports.schedulePost = schedulePost;
exports.updateScheduled = updateScheduled;
exports.cancelScheduled = cancelScheduled;
/**
 * Drafts and scheduled posts. Ported from web/src/server/services/compose.ts.
 *
 * Each scheduled job carries the server-resolved owner for the worker’s row-level security context.
 */
const drizzle_orm_1 = require("drizzle-orm");
const t = __importStar(require("../db/schema"));
const api_error_1 = require("../common/api-error");
const serialize_1 = require("./serialize");
const posts_1 = require("./posts");
async function mediaFor(s, payload) {
    const ids = payload.items.flatMap((i) => i.mediaIds);
    if (!ids.length)
        return [];
    const rows = await s.tx.query.mediaAsset.findMany({
        where: (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.mediaAsset.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.eq)(t.mediaAsset.ownerId, s.ctx.actor.id), (0, drizzle_orm_1.inArray)(t.mediaAsset.id, ids)),
        columns: serialize_1.mediaColumns,
    });
    return rows.map(serialize_1.toMediaDTO);
}
async function assertOwnMedia(s, payload) {
    const ids = payload.items.flatMap((i) => i.mediaIds);
    if (!ids.length)
        return;
    const [{ n }] = (await s.tx
        .select({ n: (0, drizzle_orm_1.count)() })
        .from(t.mediaAsset)
        .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.mediaAsset.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.eq)(t.mediaAsset.ownerId, s.ctx.actor.id), (0, drizzle_orm_1.inArray)(t.mediaAsset.id, ids))));
    if (Number(n) !== new Set(ids).size)
        throw (0, api_error_1.invalid)("One of the attachments isn’t available.");
}
// --------------------------------- drafts ---------------------------------------
async function listDrafts(s) {
    const rows = await s.tx
        .select()
        .from(t.draft)
        .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.draft.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.eq)(t.draft.userId, s.ctx.actor.id)))
        .orderBy((0, drizzle_orm_1.desc)(t.draft.updatedAt))
        .limit(100);
    const out = [];
    for (const d of rows) {
        const payload = d.payload;
        out.push({ id: d.id, payload, media: await mediaFor(s, payload), updatedAt: d.updatedAt.toISOString() });
    }
    return out;
}
async function saveDraft(s, id, payload) {
    await s.limit(`draft:${s.ctx.actor.id}`, 600, 600);
    await assertOwnMedia(s, payload);
    const ws = s.ctx.workspace.id;
    let row;
    if (id) {
        const [existing] = await s.tx.select().from(t.draft).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.draft.workspaceId, ws), (0, drizzle_orm_1.eq)(t.draft.id, id), (0, drizzle_orm_1.eq)(t.draft.userId, s.ctx.actor.id))).limit(1);
        if (!existing)
            throw (0, api_error_1.notFound)("That draft");
        [row] = await s.tx.update(t.draft).set({ payload, updatedAt: new Date() }).where((0, drizzle_orm_1.eq)(t.draft.id, id)).returning();
    }
    else {
        const [{ n }] = (await s.tx.select({ n: (0, drizzle_orm_1.count)() }).from(t.draft).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.draft.workspaceId, ws), (0, drizzle_orm_1.eq)(t.draft.userId, s.ctx.actor.id))));
        if (Number(n) >= 100)
            throw (0, api_error_1.invalid)("You have too many drafts. Delete some first.");
        [row] = await s.tx.insert(t.draft).values({ id: (0, posts_1.rid)(), workspaceId: ws, userId: s.ctx.actor.id, payload, updatedAt: new Date() }).returning();
    }
    return { id: row.id, payload, media: await mediaFor(s, payload), updatedAt: row.updatedAt.toISOString() };
}
async function deleteDraft(s, id) {
    await s.tx.delete(t.draft).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.draft.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.eq)(t.draft.id, id), (0, drizzle_orm_1.eq)(t.draft.userId, s.ctx.actor.id)));
    return { deleted: true };
}
function toScheduledDTO(r, media) {
    return {
        id: r.id,
        payload: r.payload,
        media,
        scheduledFor: r.scheduledFor.toISOString(),
        timezone: r.timezone,
        status: r.status,
        publishedPostId: r.publishedPostId,
        lastError: r.lastError,
    };
}
async function listScheduled(s) {
    const rows = await s.tx
        .select()
        .from(t.scheduledPost)
        .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.scheduledPost.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.eq)(t.scheduledPost.userId, s.ctx.actor.id), (0, drizzle_orm_1.inArray)(t.scheduledPost.status, ["PENDING", "FAILED", "PUBLISHED"])))
        .orderBy((0, drizzle_orm_1.asc)(t.scheduledPost.status), (0, drizzle_orm_1.asc)(t.scheduledPost.scheduledFor))
        .limit(100);
    const out = [];
    for (const r of rows)
        out.push(toScheduledDTO(r, await mediaFor(s, r.payload)));
    return out;
}
function validateTime(scheduledFor) {
    const now = Date.now();
    if (Number.isNaN(scheduledFor.getTime()))
        throw (0, api_error_1.invalid)("Choose a valid date and time.");
    if (scheduledFor.getTime() < now + 60_000)
        throw (0, api_error_1.invalid)("Choose a time at least 1 minute in the future.");
    if (scheduledFor.getTime() > now + 548 * 86400_000)
        throw (0, api_error_1.invalid)("Posts can be scheduled up to 18 months ahead.");
}
async function enqueue(s, scheduledId, scheduledFor) {
    const uniqueKey = `publish:${scheduledId}:${scheduledFor.getTime()}`;
    await s.tx
        .insert(t.job)
        .values({ id: (0, posts_1.rid)(), type: "publish_scheduled", uniqueKey, runAt: scheduledFor, payload: { workspaceId: s.ctx.workspace.id, userId: s.ctx.actor.id, scheduledPostId: scheduledId, scheduledFor: scheduledFor.toISOString() } })
        .onConflictDoNothing();
}
async function schedulePost(s, input) {
    await s.limit(`schedule:${s.ctx.actor.id}`, 60, 3600);
    const when = new Date(input.scheduledFor);
    validateTime(when);
    await assertOwnMedia(s, input.payload);
    const ws = s.ctx.workspace.id;
    const [{ n }] = (await s.tx
        .select({ n: (0, drizzle_orm_1.count)() })
        .from(t.scheduledPost)
        .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.scheduledPost.workspaceId, ws), (0, drizzle_orm_1.eq)(t.scheduledPost.userId, s.ctx.actor.id), (0, drizzle_orm_1.eq)(t.scheduledPost.status, "PENDING"))));
    if (Number(n) >= 50)
        throw (0, api_error_1.invalid)("You can have up to 50 scheduled posts.");
    const [row] = await s.tx
        .insert(t.scheduledPost)
        .values({ id: (0, posts_1.rid)(), workspaceId: ws, userId: s.ctx.actor.id, payload: input.payload, scheduledFor: when, timezone: input.timezone, updatedAt: new Date() })
        .returning();
    await enqueue(s, row.id, when);
    return toScheduledDTO(row, await mediaFor(s, input.payload));
}
async function lockOwn(s, id) {
    const rows = (await s.tx.execute((0, drizzle_orm_1.sql) `SELECT "status", "userId", "workspaceId" FROM ${t.scheduledPost} WHERE "id" = ${id} FOR UPDATE`)).rows;
    const locked = rows[0];
    if (!locked || locked.workspaceId !== s.ctx.workspace.id || locked.userId !== s.ctx.actor.id)
        throw (0, api_error_1.notFound)("That scheduled post");
    return locked;
}
async function updateScheduled(s, id, input) {
    const when = new Date(input.scheduledFor);
    validateTime(when);
    await assertOwnMedia(s, input.payload);
    const locked = await lockOwn(s, id);
    if (locked.status !== "PENDING")
        throw new api_error_1.ApiError("CONFLICT", "This post was already published or canceled.");
    const [row] = await s.tx
        .update(t.scheduledPost)
        .set({ payload: input.payload, scheduledFor: when, timezone: input.timezone, lastError: null, updatedAt: new Date() })
        .where((0, drizzle_orm_1.eq)(t.scheduledPost.id, id))
        .returning();
    await enqueue(s, id, when);
    return toScheduledDTO(row, await mediaFor(s, input.payload));
}
async function cancelScheduled(s, id) {
    const locked = await lockOwn(s, id);
    if (locked.status === "PUBLISHED")
        throw new api_error_1.ApiError("CONFLICT", "This post was already published.");
    await s.tx.update(t.scheduledPost).set({ status: "CANCELED", updatedAt: new Date() }).where((0, drizzle_orm_1.eq)(t.scheduledPost.id, id));
    return { canceled: true };
}
//# sourceMappingURL=compose.js.map