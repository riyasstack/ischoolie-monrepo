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
exports.publishScheduled = publishScheduled;
exports.runNext = runNext;
exports.startWorker = startWorker;
const node_crypto_1 = require("node:crypto");
const drizzle_orm_1 = require("drizzle-orm");
const zod_1 = require("zod");
const schemas_1 = require("@ischoolie/shared/schemas");
const age_1 = require("../accounts/age");
const t = __importStar(require("../db/schema"));
const tx_1 = require("../db/tx");
const api_error_1 = require("../common/api-error");
const posts_1 = require("../social/posts");
const link_preview_1 = require("./link-preview");
const deliver_1 = require("../push/deliver");
const queue_1 = require("../push/queue");
const schedule = zod_1.z.object({ scheduledPostId: schemas_1.idSchema, scheduledFor: zod_1.z.string().datetime(), workspaceId: schemas_1.idSchema, userId: schemas_1.idSchema });
const preview = zod_1.z.object({ workspaceId: schemas_1.idSchema, requestedBy: schemas_1.idSchema, url: zod_1.z.string().url() });
/** The author and workspace were recorded by the server, never supplied by the client. */
async function publishScheduled(db, input) {
    const { workspaceId, userId, scheduledPostId, scheduledFor } = schedule.parse(input);
    return (0, tx_1.withActor)(db, { workspaceId, userId }, async (tx) => {
        const [row] = await tx
            .select()
            .from(t.scheduledPost)
            .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.scheduledPost.id, scheduledPostId), (0, drizzle_orm_1.eq)(t.scheduledPost.workspaceId, workspaceId), (0, drizzle_orm_1.eq)(t.scheduledPost.userId, userId)))
            .for("update");
        if (!row || row.status !== "PENDING" || row.scheduledFor.toISOString() !== scheduledFor)
            return "skipped";
        if (row.scheduledFor.getTime() > Date.now())
            throw new Error("Not due yet");
        const update = async (status, lastError, publishedPostId = null) => {
            await tx
                .update(t.scheduledPost)
                .set({ status, lastError, publishedPostId, updatedAt: new Date() })
                .where((0, drizzle_orm_1.eq)(t.scheduledPost.id, row.id));
            return status;
        };
        const [existing] = await tx
            .select({ id: t.post.id })
            .from(t.post)
            .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.post.publicationKey, "sched:" + row.id + ":0"), (0, drizzle_orm_1.eq)(t.post.authorId, userId)));
        if (existing)
            return update("PUBLISHED", null, existing.id);
        const [actor] = await tx
            .select({ id: t.user.id, handle: t.user.handle, suspended: t.user.suspended })
            .from(t.user)
            .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.user.id, userId), (0, drizzle_orm_1.eq)(t.user.workspaceId, workspaceId)));
        if (!actor || actor.suspended)
            return update("FAILED", "The author is no longer active.");
        const [account] = await tx.select().from(t.accountPrivate).where((0, drizzle_orm_1.eq)(t.accountPrivate.userId, userId));
        const age = account ? (0, age_1.ageOn)(account.birthDate, Date.now()) : 0;
        if (age < age_1.MINIMUM_AGE)
            return update("FAILED", "Account age verification required.");
        if (age < age_1.ADULT_AGE) {
            const [consent] = await tx
                .select()
                .from(t.accountConsent)
                .where((0, drizzle_orm_1.eq)(t.accountConsent.childId, userId))
                .orderBy((0, drizzle_orm_1.desc)(t.accountConsent.createdAt), (0, drizzle_orm_1.desc)(t.accountConsent.id))
                .limit(1);
            if (!consent?.granted)
                return update("FAILED", "Guardian consent required.");
        }
        const payload = schemas_1.composeSchema.safeParse(row.payload);
        if (!payload.success)
            return update("FAILED", "This post no longer passes validation.");
        try {
            const ids = await tx.transaction((inner) => (0, posts_1.publishThread)(inner, {
                workspace: { id: workspaceId },
                actor,
                userId,
                viewer: "member",
                member: true,
                session: null,
                profile: null,
            }, payload.data, { publicationKey: "sched:" + row.id }));
            return update("PUBLISHED", null, ids[0]);
        }
        catch (e) {
            if (e instanceof api_error_1.ApiError)
                return update("FAILED", e.message);
            throw e;
        }
    });
}
/** Consume the transactional Job table during coexistence. Leave pre-migration
 * schedules without an actor for the existing runner until they are backfilled. Push jobs
 * (push/queue.ts) are taken only by a worker that can send them. */
async function runNext(db, storage, push) {
    const lease = (0, node_crypto_1.randomUUID)();
    const [job] = (await db.execute((0, drizzle_orm_1.sql) `
    UPDATE "Job" SET status='RUNNING', "lockedBy"=${lease}, "lockedAt"=now(), attempts=attempts+1
    WHERE id=(SELECT id FROM "Job"
      WHERE (type='link_preview' OR (type='publish_scheduled' AND payload ? 'workspaceId' AND payload ? 'userId')
             OR (${push ? 1 : 0} = 1 AND type IN (${queue_1.PUSH_JOB}, ${queue_1.RECEIPTS_JOB})))
        AND ((status='QUEUED' AND "runAt"<=now()) OR (status='RUNNING' AND "lockedAt"<now()-interval '5 minutes'))
      ORDER BY "runAt",id LIMIT 1 FOR UPDATE SKIP LOCKED)
    RETURNING id,type,payload,attempts,"maxAttempts"
  `)).rows;
    if (!job)
        return false;
    const owned = (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.job.id, job.id), (0, drizzle_orm_1.eq)(t.job.lockedBy, lease));
    try {
        if (job.type === "publish_scheduled")
            await publishScheduled(db, job.payload);
        else if (job.type === queue_1.PUSH_JOB && push)
            await (0, deliver_1.deliverPush)(push, job.payload);
        else if (job.type === queue_1.RECEIPTS_JOB && push)
            await (0, deliver_1.checkPhoneReceipts)(push, job.payload);
        else
            await (0, link_preview_1.fetchAndStorePreview)(db, storage, preview.parse(job.payload));
        await db.update(t.job).set({ status: "DONE", lockedAt: null, lockedBy: null, finishedAt: new Date(), lastError: null }).where(owned);
    }
    catch {
        const terminal = job.attempts >= job.maxAttempts;
        await db
            .update(t.job)
            .set({
            status: terminal ? "FAILED" : "QUEUED",
            lockedAt: null,
            lockedBy: null,
            finishedAt: terminal ? new Date() : null,
            runAt: new Date(Date.now() + Math.min(3600000, 15000 * 2 ** job.attempts)),
            lastError: "Background task failed",
        })
            .where(owned);
    }
    return true;
}
function startWorker(db, storage, push) {
    let active;
    let cleanupAt = 0;
    async function tick() {
        if (Date.now() >= cleanupAt) {
            cleanupAt = Date.now() + 3600000;
            await db.execute((0, drizzle_orm_1.sql) `SELECT rls.purge_expired_sessions(now()::timestamp)`);
            const expired = (await db.execute((0, drizzle_orm_1.sql) `SELECT * FROM rls.purge_expired_uploads(now()::timestamp, 100)`)).rows;
            for (const row of expired)
                await storage.deletePrefix("ws/" + row.workspace_id + "/uploads/" + row.id + "/");
            // Finished push jobs are only kept two days (their keys hold time slots, so nothing repeats).
            await db.execute((0, drizzle_orm_1.sql) `DELETE FROM "Job" WHERE type IN (${queue_1.PUSH_JOB}, ${queue_1.RECEIPTS_JOB}) AND status IN ('DONE', 'FAILED') AND "finishedAt" < now() - interval '2 days'`);
        }
        for (let n = 0; n < 10; n++)
            if (!(await runNext(db, storage, push)))
                break;
    }
    const timer = setInterval(() => {
        if (!active)
            active = tick()
                .catch(() => {
                console.error("Background processing failed. Check database and storage connectivity.");
            })
                .finally(() => {
                active = undefined;
            });
    }, 5000);
    timer.unref();
    return async () => {
        clearInterval(timer);
        await active;
    };
}
//# sourceMappingURL=worker.js.map