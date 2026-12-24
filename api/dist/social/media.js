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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.UPLOAD_PART_SIZE = exports.BUNDLED_GIFS = exports.LIMITS = void 0;
exports.upload = upload;
exports.setAlt = setAlt;
exports.deleteUnattached = deleteUnattached;
exports.serveMedia = serveMedia;
exports.pickBundledGif = pickBundledGif;
exports.startPartedUpload = startPartedUpload;
exports.putUploadPart = putUploadPart;
exports.completePartedUpload = completePartedUpload;
/**
 * Uploads and authorized media delivery. Ported from web/src/server/services/media.ts.
 *
 * Accepted: JPEG/PNG/WebP images (≤ 5 MB, re-encoded, which strips EXIF/location metadata and
 * normalises orientation), GIF (≤ 15 MB, animation kept), MP4/WebM video (≤ 40 MB, stored as
 * uploaded). The file type is decided by content sniffing, never by what the browser says.
 *
 * Delivery authorizes every read: post media follows post visibility; message media needs
 * conversation membership (never cached); unattached uploads are visible only to their owner;
 * profile, circle, story, institution and link-card images are visible inside the workspace.
 */
const common_1 = require("@nestjs/common");
const sharp_1 = __importDefault(require("sharp"));
const drizzle_orm_1 = require("drizzle-orm");
const t = __importStar(require("../db/schema"));
const api_error_1 = require("../common/api-error");
const policy_1 = require("./policy");
const graph_1 = require("./graph");
const serialize_1 = require("./serialize");
const posts_1 = require("./posts");
const storage_1 = require("./storage");
const log = new common_1.Logger("media");
exports.LIMITS = { IMAGE: 5 * 1024 * 1024, GIF: 15 * 1024 * 1024, VIDEO: 40 * 1024 * 1024 };
const SCOPES = ["POST", "MESSAGE", "PROFILE", "LIST", "MOMENT", "INSTITUTION"];
/** A storage failure is different from an unreadable file: report it as such. */
async function save(storage, key, data) {
    try {
        await storage.put(key, data);
    }
    catch (e) {
        log.error(`storage_put_failed: ${e instanceof Error ? `${e.name}: ${e.message}` : String(e)}`);
        throw new api_error_1.ApiError("INTERNAL", "Your upload couldn’t be saved right now. Try again in a moment.");
    }
}
function sniff(buf) {
    if (buf.length < 12)
        return null;
    if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff)
        return { kind: "IMAGE", mime: "image/jpeg" };
    if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])))
        return { kind: "IMAGE", mime: "image/png" };
    if (buf.subarray(0, 4).toString("ascii") === "RIFF" && buf.subarray(8, 12).toString("ascii") === "WEBP")
        return { kind: "IMAGE", mime: "image/webp" };
    if (buf.subarray(0, 6).toString("ascii") === "GIF87a" || buf.subarray(0, 6).toString("ascii") === "GIF89a")
        return { kind: "GIF", mime: "image/gif" };
    if (buf.subarray(4, 8).toString("ascii") === "ftyp")
        return { kind: "VIDEO", mime: "video/mp4" };
    if (buf[0] === 0x1a && buf[1] === 0x45 && buf[2] === 0xdf && buf[3] === 0xa3)
        return { kind: "VIDEO", mime: "video/webm" };
    return null;
}
/** 300 MB of uploads per member. */
async function assertQuota(s, adding) {
    const [row] = await s.tx
        .select({ used: (0, drizzle_orm_1.sum)(t.mediaAsset.bytes) })
        .from(t.mediaAsset)
        .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.mediaAsset.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.eq)(t.mediaAsset.ownerId, s.ctx.actor.id)));
    if (Number(row?.used ?? 0) + adding > 300 * 1024 * 1024) {
        throw new api_error_1.ApiError("PAYLOAD_TOO_LARGE", "You’ve reached your 300 MB upload limit. Delete some uploads to add more.");
    }
}
async function upload(s, storage, buf, opts) {
    await s.limit(`upload:${s.ctx.actor.id}`, 60, 600, "Too many uploads. Try again in a few minutes.");
    if (!SCOPES.includes(opts.scope))
        throw (0, api_error_1.invalid)("Unknown upload purpose.");
    const scope = opts.scope;
    await assertQuota(s, buf.length);
    if (buf.length > exports.LIMITS.VIDEO)
        throw new api_error_1.ApiError("PAYLOAD_TOO_LARGE", "Files must be 40 MB or smaller.");
    const type = sniff(buf);
    if (!type)
        throw new api_error_1.ApiError("UNSUPPORTED_MEDIA", "Unsupported file. Use JPEG, PNG, WebP, GIF, MP4 or WebM.");
    if (type.kind === "IMAGE" && buf.length > exports.LIMITS.IMAGE)
        throw new api_error_1.ApiError("PAYLOAD_TOO_LARGE", "Images must be 5 MB or smaller.");
    if (type.kind === "GIF" && buf.length > exports.LIMITS.GIF)
        throw new api_error_1.ApiError("PAYLOAD_TOO_LARGE", "GIFs must be 15 MB or smaller.");
    if (scope !== "POST" && scope !== "MESSAGE" && type.kind !== "IMAGE")
        throw (0, api_error_1.invalid)("Profile, circle, story and institution images must be JPEG, PNG or WebP.");
    const id = (0, posts_1.rid)();
    const base = `ws/${s.ctx.workspace.id}/${id}`;
    let storageKey;
    let thumbKey = null;
    let width = null;
    let height = null;
    let mime = type.mime;
    let bytes = buf.length;
    try {
        if (type.kind === "IMAGE") {
            const img = (0, sharp_1.default)(buf, { failOn: "error", limitInputPixels: 50_000_000 }).rotate();
            const meta = await img.metadata();
            if (!meta.width || !meta.height)
                throw new Error("no dimensions");
            const maxSide = scope === "PROFILE" ? 1500 : 4096;
            const out = await img
                .resize({ width: maxSide, height: maxSide, fit: "inside", withoutEnlargement: true })
                .jpeg({ quality: 86, mozjpeg: true })
                .toBuffer({ resolveWithObject: true });
            width = out.info.width;
            height = out.info.height;
            mime = "image/jpeg";
            bytes = out.data.length;
            storageKey = `${base}.jpg`;
            await save(storage, storageKey, out.data);
            if (Math.max(width, height) > 900) {
                const thumb = await (0, sharp_1.default)(out.data).resize({ width: 900, height: 900, fit: "inside" }).jpeg({ quality: 80 }).toBuffer();
                thumbKey = `${base}_thumb.jpg`;
                await save(storage, thumbKey, thumb);
            }
        }
        else if (type.kind === "GIF") {
            const meta = await (0, sharp_1.default)(buf, { animated: true, limitInputPixels: 50_000_000 }).metadata();
            if (!meta.width)
                throw new Error("bad gif");
            width = meta.width;
            height = meta.pageHeight ?? meta.height ?? null;
            storageKey = `${base}.gif`;
            await save(storage, storageKey, buf);
            const still = await (0, sharp_1.default)(buf, { pages: 1 }).jpeg({ quality: 80 }).toBuffer();
            thumbKey = `${base}_still.jpg`;
            await save(storage, thumbKey, still);
        }
        else {
            storageKey = `${base}.${type.mime === "video/mp4" ? "mp4" : "webm"}`;
            await save(storage, storageKey, buf);
            // Dimensions come from the client's decoded metadata (bounded); no server transcoding.
            const clamp = (n) => (n && Number.isFinite(n) && n > 0 && n <= 8192 ? Math.round(n) : null);
            width = clamp(opts.width);
            height = clamp(opts.height);
            // Poster frame captured by the browser; re-encoded like any image (optional).
            if (opts.poster && opts.poster.length <= exports.LIMITS.IMAGE) {
                try {
                    const p = await (0, sharp_1.default)(opts.poster, { failOn: "error", limitInputPixels: 50_000_000 })
                        .rotate()
                        .resize({ width: 1280, height: 1280, fit: "inside", withoutEnlargement: true })
                        .jpeg({ quality: 80 })
                        .toBuffer({ resolveWithObject: true });
                    thumbKey = `${base}_poster.jpg`;
                    await save(storage, thumbKey, p.data);
                    width = width ?? p.info.width;
                    height = height ?? p.info.height;
                }
                catch {
                    thumbKey = null; // an unreadable poster never blocks the video upload
                }
            }
        }
    }
    catch (e) {
        if (e instanceof api_error_1.ApiError)
            throw e;
        log.warn(`media_decode_failed ${type.kind} ${type.mime} ${buf.length}: ${e instanceof Error ? `${e.name}: ${e.message}` : String(e)}`);
        throw new api_error_1.ApiError("UNSUPPORTED_MEDIA", "That file couldn’t be read. It may be damaged.");
    }
    const [row] = await s.tx
        .insert(t.mediaAsset)
        .values({
        id,
        workspaceId: s.ctx.workspace.id,
        ownerId: s.ctx.actor.id,
        kind: type.kind,
        scope,
        mime,
        storageKey,
        thumbKey,
        width,
        height,
        bytes,
        durationMs: opts.durationMs && opts.durationMs > 0 && opts.durationMs < 3_600_000 ? Math.round(opts.durationMs) : null,
        alt: (opts.alt ?? "").slice(0, 1000),
        status: "READY",
    })
        .returning();
    return (0, serialize_1.toMediaDTO)(row);
}
async function setAlt(s, id, alt) {
    const [m] = await s.tx.select().from(t.mediaAsset).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.mediaAsset.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.eq)(t.mediaAsset.id, id))).limit(1);
    if (!m)
        throw (0, api_error_1.notFound)("That file");
    if (m.ownerId !== s.ctx.actor.id)
        throw (0, api_error_1.forbidden)("You can only describe your own media.");
    if (m.kind === "VIDEO")
        throw (0, api_error_1.invalid)("Descriptions are supported for photos and GIFs.");
    const [row] = await s.tx.update(t.mediaAsset).set({ alt }).where((0, drizzle_orm_1.eq)(t.mediaAsset.id, id)).returning();
    return (0, serialize_1.toMediaDTO)(row);
}
async function deleteUnattached(s, storage, id) {
    const m = await s.tx.query.mediaAsset.findFirst({
        where: (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.mediaAsset.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.eq)(t.mediaAsset.id, id)),
        with: { postLinks: { columns: { postId: true } }, messageLinks: { columns: { messageId: true } } },
    });
    if (!m || m.ownerId !== s.ctx.actor.id)
        throw (0, api_error_1.notFound)("That file");
    if (m.postLinks.length || m.messageLinks.length)
        throw (0, api_error_1.invalid)("Attached media can’t be deleted separately.");
    const n = async (q) => Number((await q)[0]?.n ?? 0);
    const inUse = await n(s.tx.select({ n: (0, drizzle_orm_1.count)() }).from(t.user).where((0, drizzle_orm_1.or)((0, drizzle_orm_1.eq)(t.user.avatarMediaId, id), (0, drizzle_orm_1.eq)(t.user.bannerMediaId, id))));
    const onInstitution = await n(s.tx.select({ n: (0, drizzle_orm_1.count)() }).from(t.institution).where((0, drizzle_orm_1.or)((0, drizzle_orm_1.eq)(t.institution.logoMediaId, id), (0, drizzle_orm_1.eq)(t.institution.coverMediaId, id))));
    if (inUse || onInstitution)
        throw (0, api_error_1.invalid)("This image is in use on a profile.");
    await s.tx.delete(t.mediaAsset).where((0, drizzle_orm_1.eq)(t.mediaAsset.id, id));
    await storage.delete(m.storageKey);
    if (m.thumbKey)
        await storage.delete(m.thumbKey);
    return { deleted: true };
}
/** Open-ended ranges ("bytes=N-", what video players send) get at most 4 MB per response. */
const MAX_RANGE_BYTES = 4 * 1024 * 1024;
async function serveMedia(s, storage, id, variant, rangeHeader) {
    const ws = s.ctx.workspace.id;
    const m = await s.tx.query.mediaAsset.findFirst({
        where: (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.mediaAsset.workspaceId, ws), (0, drizzle_orm_1.eq)(t.mediaAsset.id, id)),
        with: {
            postLinks: { with: { post: { with: { author: graph_1.userCard } } } },
            messageLinks: { with: { message: { columns: { conversationId: true, createdAt: true } } } },
        },
    });
    if (!m)
        throw (0, api_error_1.notFound)("That file");
    let cache = "private, max-age=86400";
    const g = await (0, graph_1.loadViewerGraph)(s.tx, s.ctx);
    if (m.messageLinks.length) {
        const link = m.messageLinks[0];
        const [p] = await s.tx
            .select()
            .from(t.participant)
            .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.participant.conversationId, link.message.conversationId), (0, drizzle_orm_1.eq)(t.participant.userId, s.ctx.actor.id)))
            .limit(1);
        if (!p || p.leftAt || (p.hiddenBefore && link.message.createdAt <= p.hiddenBefore))
            throw (0, api_error_1.notFound)("That file");
        cache = "private, no-store";
    }
    else if (m.postLinks.length) {
        const post = m.postLinks[0].post;
        if ((0, policy_1.postAccess)(g, post) !== "ok")
            throw (0, api_error_1.notFound)("That file");
        if (post.author.isProtected)
            cache = "private, no-store";
    }
    else if (m.scope === "CARD" || m.scope === "INSTITUTION") {
        // Link-card images are re-encoded copies of public web images, and institution logos and
        // covers are public identity; both are visible within the workspace.
    }
    else if (m.scope === "PROFILE" || m.scope === "LIST" || m.scope === "MOMENT") {
        // Visible within the workspace, except across blocks.
        if (m.ownerId !== s.ctx.actor.id && (0, policy_1.authorAccess)(g, { id: m.ownerId, isProtected: false, suspended: false }) === "blocked_by")
            throw (0, api_error_1.notFound)("That file");
    }
    else if (m.ownerId !== s.ctx.actor.id) {
        throw (0, api_error_1.notFound)("That file");
    }
    const key = (variant === "thumb" || variant === "still") && m.thumbKey ? m.thumbKey : m.storageKey;
    const mime = key === m.storageKey ? m.mime : "image/jpeg";
    const obj = await storage.get(key);
    if (!obj)
        throw new api_error_1.ApiError("GONE", "This file is no longer available.");
    const headers = {
        "content-type": mime,
        "cache-control": cache,
        "accept-ranges": "bytes",
        "x-content-type-options": "nosniff",
        "content-security-policy": "default-src 'none'; img-src 'self'; media-src 'self'; style-src 'unsafe-inline'",
        "content-disposition": "inline",
    };
    const range = rangeHeader?.match(/^bytes=(\d*)-(\d*)$/);
    if (range && (range[1] || range[2])) {
        let start = range[1] ? parseInt(range[1], 10) : obj.size - parseInt(range[2], 10);
        let end = range[1] && range[2] ? parseInt(range[2], 10) : range[1] ? start + MAX_RANGE_BYTES - 1 : obj.size - 1;
        start = Math.max(0, start);
        end = Math.min(obj.size - 1, end);
        if (start > end)
            return { status: 416, headers: { "content-range": `bytes */${obj.size}` }, body: null };
        headers["content-range"] = `bytes ${start}-${end}/${obj.size}`;
        headers["content-length"] = String(end - start + 1);
        return { status: 206, headers, body: obj.stream({ start, end }) };
    }
    headers["content-length"] = String(obj.size);
    return { status: 200, headers, body: obj.stream() };
}
/** The bundled GIF collection, labelled as such (no external GIF provider). */
exports.BUNDLED_GIFS = [
    { file: "bounce.gif", title: "Bouncing ball", alt: "Animated blue ball bouncing with a soft shadow." },
    { file: "clap.gif", title: "Great job!", alt: "Animated yellow star pulsing with the words Great job!" },
    { file: "spinner.gif", title: "Spinner", alt: "Animated green plus sign spinning." },
    { file: "thinking.gif", title: "Studying…", alt: "Animated purple text reading Studying with dots appearing." },
];
/** Copies a bundled GIF into the viewer's uploads so it can be attached like any upload. */
async function pickBundledGif(s, storage, file, scope) {
    const g = exports.BUNDLED_GIFS.find((x) => x.file === file);
    if (!g)
        throw (0, api_error_1.notFound)("That GIF");
    const obj = await storage.get(`seed/gifs/${g.file}`);
    if (!obj)
        throw new api_error_1.ApiError("GONE", "That GIF is missing from this build.");
    const [row] = await s.tx
        .insert(t.mediaAsset)
        .values({ id: (0, posts_1.rid)(), workspaceId: s.ctx.workspace.id, ownerId: s.ctx.actor.id, kind: "GIF", scope, mime: "image/gif", storageKey: `seed/gifs/${g.file}`, width: 320, height: 240, bytes: 0, alt: g.alt })
        .returning();
    return (0, serialize_1.toMediaDTO)(row);
}
// ------------------------------------------------------------------ uploads in parts
//
// Larger files are sent in 4 MB parts: start → parts (any order, retryable) → complete. Parts wait
// in storage under ws/<workspace>/uploads/<id>/; completing reassembles the file and runs the exact
// same checks as a single-request upload, then deletes the parts.
exports.UPLOAD_PART_SIZE = 4 * 1024 * 1024;
const UPLOAD_TTL_MS = 60 * 60 * 1000;
const partPrefix = (workspaceId, uploadId) => `ws/${workspaceId}/uploads/${uploadId}`;
async function startPartedUpload(s, size) {
    await s.limit(`upload-start:${s.ctx.actor.id}`, 60, 600, "Too many uploads. Try again in a few minutes.");
    if (!Number.isInteger(size) || size <= 0)
        throw (0, api_error_1.invalid)("Choose a file to upload.");
    if (size > exports.LIMITS.VIDEO)
        throw new api_error_1.ApiError("PAYLOAD_TOO_LARGE", "Files must be 40 MB or smaller.");
    await assertQuota(s, size);
    // At most a few unfinished uploads per person (abandoned ones expire after an hour).
    const [{ n }] = (await s.tx
        .select({ n: (0, drizzle_orm_1.count)() })
        .from(t.mediaUpload)
        .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.mediaUpload.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.eq)(t.mediaUpload.ownerId, s.ctx.actor.id), (0, drizzle_orm_1.gt)(t.mediaUpload.expiresAt, new Date()))));
    if (Number(n) >= 5)
        throw new api_error_1.ApiError("RATE_LIMITED", "Finish or cancel your other uploads first.");
    const parts = Math.ceil(size / exports.UPLOAD_PART_SIZE);
    const [row] = await s.tx
        .insert(t.mediaUpload)
        .values({ id: (0, posts_1.rid)(), workspaceId: s.ctx.workspace.id, ownerId: s.ctx.actor.id, size, parts, expiresAt: new Date(Date.now() + UPLOAD_TTL_MS) })
        .returning();
    return { id: row.id, partSize: exports.UPLOAD_PART_SIZE, parts };
}
async function ownUpload(s, id) {
    const [u] = await s.tx
        .select()
        .from(t.mediaUpload)
        .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.mediaUpload.id, id), (0, drizzle_orm_1.eq)(t.mediaUpload.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.eq)(t.mediaUpload.ownerId, s.ctx.actor.id)))
        .limit(1);
    if (!u || u.expiresAt < new Date())
        throw (0, api_error_1.notFound)("That upload");
    return u;
}
async function putUploadPart(s, storage, id, index, body, declared) {
    const u = await ownUpload(s, id);
    if (!Number.isInteger(index) || index < 0 || index >= u.parts)
        throw (0, api_error_1.invalid)("Unknown upload part.");
    const expected = index === u.parts - 1 ? u.size - exports.UPLOAD_PART_SIZE * (u.parts - 1) : exports.UPLOAD_PART_SIZE;
    if (declared !== null && Number.isFinite(declared) && declared !== expected)
        throw (0, api_error_1.invalid)("That upload part has the wrong size.");
    if (body.length !== expected)
        throw (0, api_error_1.invalid)("That upload part has the wrong size.");
    await storage.put(`${partPrefix(u.workspaceId, u.id)}/${index}`, body);
    await s.tx.update(t.mediaUpload).set({ received: u.received + 1 }).where((0, drizzle_orm_1.eq)(t.mediaUpload.id, u.id));
    return { part: index };
}
async function completePartedUpload(s, storage, id, opts) {
    const u = await ownUpload(s, id);
    try {
        const chunks = [];
        for (let i = 0; i < u.parts; i++) {
            const obj = await storage.get(`${partPrefix(u.workspaceId, u.id)}/${i}`);
            if (!obj)
                throw (0, api_error_1.invalid)(`Part ${i + 1} of ${u.parts} didn’t arrive. Try the upload again.`);
            chunks.push(await (0, storage_1.readAll)(obj));
        }
        const data = Buffer.concat(chunks);
        if (data.length !== u.size)
            throw (0, api_error_1.invalid)("The upload is incomplete. Try it again.");
        return await upload(s, storage, data, opts);
    }
    finally {
        await storage.deletePrefix(partPrefix(u.workspaceId, u.id));
        await s.tx.delete(t.mediaUpload).where((0, drizzle_orm_1.eq)(t.mediaUpload.id, u.id));
    }
}
//# sourceMappingURL=media.js.map