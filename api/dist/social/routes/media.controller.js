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
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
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
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.MediaRoutes = void 0;
/**
 * Media and GIFs: the old API's /media and /gifs routes. Uploads are multipart forms ("file",
 * optional "poster", and the fields scope, alt, width, height, durationMs); large files can come
 * in 4 MB raw parts. Every read is authorized (see ../media.ts) and streamed.
 */
const common_1 = require("@nestjs/common");
const platform_express_1 = require("@nestjs/platform-express");
const multer_1 = require("multer");
const zod_1 = require("zod");
const schemas_1 = require("@ischoolie/shared/schemas");
const access_1 = require("../../auth/access");
const api_error_1 = require("../../common/api-error");
const envelope_1 = require("../../common/envelope");
const zod_pipe_1 = require("../../common/zod.pipe");
const scope_1 = require("../scope");
const Media = __importStar(require("../media"));
const storage_1 = require("../storage");
const core_controller_1 = require("./core.controller");
const formFiles = (0, platform_express_1.FileFieldsInterceptor)([
    { name: "file", maxCount: 1 },
    { name: "poster", maxCount: 1 },
], { storage: (0, multer_1.memoryStorage)(), limits: { fileSize: Media.LIMITS.VIDEO, files: 2, fields: 10, fieldSize: 8 * 1024 } });
/** Upload details sent alongside a file (purpose, alt text, dimensions, video poster). */
function uploadOptions(body, files) {
    const num = (k) => (body[k] ? Number(body[k]) : undefined);
    return { scope: String(body.scope ?? "POST"), alt: String(body.alt ?? ""), width: num("width"), height: num("height"), durationMs: num("durationMs"), poster: files.poster?.[0]?.buffer };
}
/**
 * Photos, videos and GIFs may be shown by the website, which is on another site than this server
 * (riyasexpo-ischoolie.expo.app and the server's own address): without this, browsers refuse them
 * ("same-site" everywhere else, app.ts). A plain image load carries no sign-in (the website sends
 * its token in a header, never a cookie), so it only ever gets what a visitor may see anyway.
 */
const SHOWN_ANYWHERE = { "cross-origin-resource-policy": "cross-origin" };
let MediaRoutes = class MediaRoutes {
    r;
    storage;
    constructor(r, storage) {
        this.r = r;
        this.storage = storage;
    }
    upload(ctx, files = {}, body = {}) {
        const file = files.file?.[0];
        if (!file)
            throw (0, api_error_1.invalid)("Choose a file to upload.");
        return this.r.run(ctx, (s) => Media.upload(s, this.storage, file.buffer, uploadOptions(body, files)));
    }
    startUpload(ctx, body) {
        return this.r.run(ctx, (s) => Media.startPartedUpload(s, body.size));
    }
    putPart(ctx, uploadId, n, req, length) {
        const body = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
        return this.r.run(ctx, (s) => Media.putUploadPart(s, this.storage, uploadId, Number.parseInt(n, 10), body, length ? Number(length) : null));
    }
    complete(ctx, uploadId, files = {}, body = {}) {
        return this.r.run(ctx, (s) => Media.completePartedUpload(s, this.storage, uploadId, uploadOptions(body, files)));
    }
    async serve(ctx, mediaId, v, range, res) {
        const out = await this.r.run(ctx, (s) => Media.serveMedia(s, this.storage, mediaId, v ?? null, range ?? null));
        res.status(out.status).set(out.headers).set(SHOWN_ANYWHERE);
        if (!out.body) {
            res.end();
            return;
        }
        out.body.on("error", () => res.destroy());
        out.body.pipe(res);
    }
    alt(ctx, mediaId, body) {
        return this.r.run(ctx, (s) => Media.setAlt(s, mediaId, body.alt));
    }
    remove(ctx, mediaId) {
        return this.r.run(ctx, (s) => Media.deleteUnattached(s, this.storage, mediaId));
    }
    gifs() {
        return Media.BUNDLED_GIFS.map((g) => ({ ...g, previewUrl: `/v1/gifs/${encodeURIComponent(g.file)}` }));
    }
    async gif(file, res) {
        const g = Media.BUNDLED_GIFS.find((x) => x.file === file);
        if (!g)
            throw new api_error_1.ApiError("NOT_FOUND", "Unknown GIF.");
        const obj = await this.storage.get(`seed/gifs/${g.file}`);
        if (!obj)
            throw new api_error_1.ApiError("GONE", "Missing GIF.");
        res.status(200).set({ "content-type": "image/gif", "cache-control": "public, max-age=86400", "content-length": String(obj.size), ...SHOWN_ANYWHERE });
        obj.stream().pipe(res);
    }
    pickGif(ctx, body) {
        return this.r.run(ctx, (s) => Media.pickBundledGif(s, this.storage, body.file, body.scope));
    }
};
exports.MediaRoutes = MediaRoutes;
__decorate([
    (0, common_1.Post)("media"),
    (0, common_1.UseInterceptors)(formFiles),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.UploadedFiles)()),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object, Object]),
    __metadata("design:returntype", void 0)
], MediaRoutes.prototype, "upload", null);
__decorate([
    (0, common_1.Post)("media/uploads"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Body)(new zod_pipe_1.ZodPipe(zod_1.z.object({ size: zod_1.z.number().int().positive() })))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], MediaRoutes.prototype, "startUpload", null);
__decorate([
    (0, common_1.Put)("media/uploads/:id/parts/:n"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", core_controller_1.id)),
    __param(2, (0, common_1.Param)("n")),
    __param(3, (0, common_1.Req)()),
    __param(4, (0, common_1.Headers)("content-length")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, Object, String]),
    __metadata("design:returntype", void 0)
], MediaRoutes.prototype, "putPart", null);
__decorate([
    (0, common_1.Post)("media/uploads/:id/complete"),
    (0, common_1.UseInterceptors)(formFiles),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", core_controller_1.id)),
    __param(2, (0, common_1.UploadedFiles)()),
    __param(3, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object, Object]),
    __metadata("design:returntype", void 0)
], MediaRoutes.prototype, "complete", null);
__decorate([
    (0, common_1.Get)("media/:id"),
    (0, access_1.Allow)("guest"),
    (0, envelope_1.Raw)(),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", core_controller_1.id)),
    __param(2, (0, common_1.Query)("v")),
    __param(3, (0, common_1.Headers)("range")),
    __param(4, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object, Object, Object]),
    __metadata("design:returntype", Promise)
], MediaRoutes.prototype, "serve", null);
__decorate([
    (0, common_1.Patch)("media/:id"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", core_controller_1.id)),
    __param(2, (0, common_1.Body)(new zod_pipe_1.ZodPipe(schemas_1.altSchema))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", void 0)
], MediaRoutes.prototype, "alt", null);
__decorate([
    (0, common_1.Delete)("media/:id"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", core_controller_1.id)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], MediaRoutes.prototype, "remove", null);
__decorate([
    (0, common_1.Get)("gifs"),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], MediaRoutes.prototype, "gifs", null);
__decorate([
    (0, common_1.Get)("gifs/:file"),
    (0, access_1.Allow)("guest"),
    (0, envelope_1.Raw)(),
    __param(0, (0, common_1.Param)("file")),
    __param(1, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], MediaRoutes.prototype, "gif", null);
__decorate([
    (0, common_1.Post)("gifs"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Body)(new zod_pipe_1.ZodPipe(zod_1.z.object({ file: zod_1.z.string().max(60), scope: zod_1.z.enum(["POST", "MESSAGE"]) })))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], MediaRoutes.prototype, "pickGif", null);
exports.MediaRoutes = MediaRoutes = __decorate([
    (0, common_1.Controller)(),
    __param(0, (0, common_1.Inject)(scope_1.Runner)),
    __param(1, (0, common_1.Inject)(storage_1.STORAGE)),
    __metadata("design:paramtypes", [scope_1.Runner, Object])
], MediaRoutes);
//# sourceMappingURL=media.controller.js.map