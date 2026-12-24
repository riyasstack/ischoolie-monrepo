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
exports.PRIVATE_FILE_MAX = void 0;
exports.savePrivateFile = savePrivateFile;
exports.deletePrivateFile = deletePrivateFile;
exports.servePrivateFile = servePrivateFile;
/**
 * Documents that must never be public: verification evidence, guardian documents and class
 * resources. Stored like any upload but served only here, after checking what each file belongs
 * to. Ported from web/src/server/institutions/files.ts.
 */
const node_crypto_1 = require("node:crypto");
const sharp_1 = __importDefault(require("sharp"));
const drizzle_orm_1 = require("drizzle-orm");
const t = __importStar(require("../db/schema"));
const api_error_1 = require("../common/api-error");
const access_1 = require("./access");
const classroom_1 = require("./classroom");
/** The old limit (Vercel's request size), kept so both APIs accept the same files. */
exports.PRIVATE_FILE_MAX = 4 * 1024 * 1024;
/** Callers check that the actor may attach a file to `owner` first. */
async function savePrivateFile(s, storage, file, owner, kind = "") {
    await s.limit(`private-file:${s.ctx.actor.id}`, 40, 3600, "Too many uploads. Try again later.");
    if (file.data.length > exports.PRIVATE_FILE_MAX)
        throw new api_error_1.ApiError("PAYLOAD_TOO_LARGE", "Documents must be 4 MB or smaller.");
    let data = file.data;
    let mime = "application/pdf";
    if (data.subarray(0, 5).toString("latin1") !== "%PDF-") {
        // Re-encoding drops location and device metadata, and rejects anything that isn't an image.
        try {
            const img = (0, sharp_1.default)(data, { failOn: "error", limitInputPixels: 50_000_000 });
            const { format } = await img.metadata();
            if (!["jpeg", "png", "webp"].includes(format ?? ""))
                throw new Error("format");
            data = await img.rotate().resize({ width: 3000, height: 3000, fit: "inside", withoutEnlargement: true }).jpeg({ quality: 85 }).toBuffer();
            mime = "image/jpeg";
        }
        catch {
            throw new api_error_1.ApiError("UNSUPPORTED_MEDIA", "Upload a PDF, JPEG, PNG or WebP file.");
        }
    }
    const id = (0, node_crypto_1.randomUUID)();
    const storageKey = `ws/${s.ctx.workspace.id}/private/${id}`;
    const name = (file.name.replace(/[^\p{L}\p{N} ._()-]/gu, "").trim() || "document").slice(-120);
    await storage.put(storageKey, data);
    const [row] = await s.tx
        .insert(t.privateFile)
        .values({ id, workspaceId: s.ctx.workspace.id, uploadedById: s.ctx.actor.id, name, mime, bytes: data.length, storageKey, kind, ...owner })
        .returning();
    return row;
}
async function deletePrivateFile(s, storage, f) {
    await s.tx.delete(t.privateFile).where((0, drizzle_orm_1.eq)(t.privateFile.id, f.id));
    await storage.delete(f.storageKey);
}
async function servePrivateFile(s, storage, id) {
    const f = await s.tx.query.privateFile.findFirst({
        where: (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.privateFile.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.eq)(t.privateFile.id, id)),
        with: {
            application: { columns: { applicantId: true } },
            guardianLink: { columns: { guardianId: true, institutionId: true } },
            resource: { columns: { institutionId: true, classId: true } },
        },
    });
    if (!f)
        throw (0, api_error_1.notFound)("That file");
    let ok = false;
    if (f.application)
        ok = f.application.applicantId === s.ctx.actor.id || !!(await (0, access_1.platformRole)(s));
    else if (f.guardianLink)
        ok =
            f.guardianLink.guardianId === s.ctx.actor.id ||
                (await (0, access_1.staffAccess)(s, f.guardianLink.institutionId).then((a) => (0, access_1.can)(a, "institution.guardians.review"), () => false));
    else if (f.resource)
        ok = await (0, classroom_1.canReadClass)(s, f.resource.institutionId, f.resource.classId, "RESOURCES");
    if (!ok)
        throw (0, api_error_1.notFound)("That file");
    const obj = await storage.get(f.storageKey);
    if (!obj)
        throw new api_error_1.ApiError("GONE", "This file is no longer available.");
    return {
        file: obj,
        headers: {
            "content-type": f.mime,
            "content-length": String(obj.size),
            "content-disposition": `attachment; filename*=UTF-8''${encodeURIComponent(f.name)}`,
            "cache-control": "private, no-store",
            "x-content-type-options": "nosniff",
            "content-security-policy": "default-src 'none'; sandbox",
        },
    };
}
//# sourceMappingURL=files.js.map