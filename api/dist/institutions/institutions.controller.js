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
exports.InstitutionRoutes = void 0;
/**
 * The institution ecosystem's routes: the old API's institutionRoutes
 * (web/src/server/institutions/routes.ts) at the same paths under /v1, same inputs and answers.
 * Every handler checks access in the service (staffAccess, needPlatform, the person's own rows).
 */
const common_1 = require("@nestjs/common");
const platform_express_1 = require("@nestjs/platform-express");
const multer_1 = require("multer");
const zod_1 = require("zod");
const schemas_1 = require("@ischoolie/shared/schemas");
const L = __importStar(require("@ischoolie/shared/institutions"));
const access_1 = require("../auth/access");
const api_error_1 = require("../common/api-error");
const envelope_1 = require("../common/envelope");
const zod_pipe_1 = require("../common/zod.pipe");
const scope_1 = require("../social/scope");
const storage_1 = require("../social/storage");
const Aca = __importStar(require("./academics"));
const App = __importStar(require("./applications"));
const Dir = __importStar(require("./directory"));
const files_1 = require("./files");
const Gua = __importStar(require("./guardians"));
const me_1 = require("./me");
const Mem = __importStar(require("./members"));
const Stu = __importStar(require("./students"));
const slug = new zod_pipe_1.ZodPipe(zod_1.z.string().min(1).max(160).regex(/^[a-z0-9-]+$/, "Unknown institution."));
const id = new zod_pipe_1.ZodPipe(schemas_1.idSchema);
const kind = new zod_pipe_1.ZodPipe(zod_1.z.enum(L.STRUCTURE_KINDS));
const search = zod_1.z.string().max(120).default("");
const type = zod_1.z.enum(Object.keys(L.INSTITUTION_TYPES));
const W = "workspace/institutions/:id";
/** Multipart: one document and text fields. The size limit with the old wording is in app.ts. */
const docForm = (0, platform_express_1.FileFieldsInterceptor)([{ name: "file", maxCount: 1 }], { storage: (0, multer_1.memoryStorage)(), limits: { fileSize: files_1.PRIVATE_FILE_MAX + 64 * 1024, files: 1, fields: 20, fieldSize: 16 * 1024 } });
const doc = (files) => {
    const f = files?.file?.[0];
    return f ? { name: Buffer.from(f.originalname, "latin1").toString("utf8"), data: f.buffer } : null;
};
const directoryQ = zod_1.z.object({ q: search, type: type.optional(), city: search, state: search, program: search, cursor: zod_1.z.string().max(10).optional() });
const queueQ = zod_1.z.object({ queue: zod_1.z.enum(["pending", "review", "info", "approved", "rejected", "disputes"]).default("pending") });
const platformStatusQ = zod_1.z.object({ status: zod_1.z.enum(["VERIFIED", "SUSPENDED", "REVOKED"]).optional() });
const statusBody = L.reviewNoteSchema.extend({ action: zod_1.z.enum(["suspend", "reinstate", "revoke"]) });
const studentsQ = zod_1.z.object({ q: search, class: schemas_1.idSchema.optional(), cursor: zod_1.z.string().max(10).optional() });
const enrollmentQ = zod_1.z.object({ class: schemas_1.idSchema.optional(), closed: zod_1.z.enum(["1"]).optional() });
let InstitutionRoutes = class InstitutionRoutes {
    r;
    storage;
    constructor(r, storage) {
        this.r = r;
        this.storage = storage;
    }
    // ------------------------------------------------------------------ public discovery
    list(ctx, q) {
        return this.r.run(ctx, (s) => Dir.listInstitutions(s, q));
    }
    publicPage(ctx, sl) {
        return this.r.run(ctx, (s) => Dir.publicInstitution(s, sl));
    }
    requestMembership(ctx, sl, body) {
        return this.r.run(ctx, (s) => Mem.requestMembership(s, sl, body));
    }
    enrollmentOptions(ctx, sl) {
        return this.r.run(ctx, (s) => Stu.enrollmentOptions(s, sl));
    }
    createClaim(ctx, sl, body) {
        return this.r.run(ctx, (s) => Stu.createClaim(s, sl, body));
    }
    // ------------------------------------------------------------------ the signed-in person
    workspaces(ctx) {
        return this.r.run(ctx, (s) => (0, me_1.myWorkspaces)(s));
    }
    respondMembership(ctx, mid, body) {
        return this.r.run(ctx, (s) => Mem.respondMembership(s, mid, body.action));
    }
    updateMyClaim(ctx, cid, body) {
        return this.r.run(ctx, (s) => Stu.updateMyClaim(s, cid, body));
    }
    studentWorkspace(ctx, iid) {
        return this.r.run(ctx, (s) => Stu.studentWorkspace(s, iid));
    }
    requestGuardian(ctx, iid, body) {
        return this.r.run(ctx, (s) => Gua.requestGuardian(s, iid, body));
    }
    studentConsent(ctx, iid, link, body) {
        return this.r.run(ctx, (s) => Gua.studentConsent(s, iid, link, body.consent));
    }
    acceptGuardian(ctx, body) {
        return this.r.run(ctx, (s) => Gua.acceptGuardian(s, body));
    }
    guardianWorkspace(ctx, link) {
        return this.r.run(ctx, (s) => Gua.guardianWorkspace(s, link));
    }
    leaveGuardian(ctx, link) {
        return this.r.run(ctx, (s) => Gua.leaveGuardian(s, link));
    }
    guardianFile(ctx, link, files) {
        const f = doc(files);
        if (!f)
            throw (0, api_error_1.invalid)("Choose a file to upload.");
        return this.r.run(ctx, (s) => Gua.addGuardianEvidence(s, this.storage, link, f));
    }
    async privateFile(ctx, fid, res) {
        const out = await this.r.run(ctx, (s) => (0, files_1.servePrivateFile)(s, this.storage, fid));
        res.status(200).set(out.headers);
        const body = out.file.stream();
        body.on("error", () => res.destroy());
        body.pipe(res);
    }
    // ------------------------------------------------------------------ applications
    createApplication(ctx, body) {
        return this.r.run(ctx, (s) => App.createApplication(s, body));
    }
    getApplication(ctx, aid) {
        return this.r.run(ctx, (s) => App.getApplication(s, aid));
    }
    updateApplication(ctx, aid, body) {
        return this.r.run(ctx, (s) => App.updateApplication(s, aid, body));
    }
    submit(ctx, aid, body) {
        return this.r.run(ctx, (s) => App.submitApplication(s, aid, body));
    }
    withdraw(ctx, aid) {
        return this.r.run(ctx, (s) => App.withdrawApplication(s, aid));
    }
    addEvidence(ctx, aid, files, body = {}) {
        const f = doc(files);
        if (!f)
            throw (0, api_error_1.invalid)("Choose a file to upload.");
        return this.r.run(ctx, (s) => App.addEvidence(s, this.storage, aid, f, String(body.kind ?? "")));
    }
    removeEvidence(ctx, aid, fid) {
        return this.r.run(ctx, (s) => App.removeEvidence(s, this.storage, aid, fid));
    }
    // ------------------------------------------------------------------ iSchoolie verification center
    queue(ctx, q) {
        return this.r.run(ctx, (s) => App.reviewQueue(s, q.queue));
    }
    assign(ctx, aid) {
        return this.r.run(ctx, (s) => App.assignReview(s, aid));
    }
    note(ctx, aid, body) {
        return this.r.run(ctx, (s) => App.addReviewNote(s, aid, body.note));
    }
    requestInfo(ctx, aid, body) {
        return this.r.run(ctx, (s) => App.sendBack(s, aid, "MORE_INFO", body.note));
    }
    reject(ctx, aid, body) {
        return this.r.run(ctx, (s) => App.sendBack(s, aid, "REJECTED", body.note));
    }
    approve(ctx, aid, body) {
        return this.r.run(ctx, (s) => App.approveApplication(s, aid, body));
    }
    platformInstitutions(ctx, q) {
        return this.r.run(ctx, (s) => App.platformInstitutions(s, q.status));
    }
    setStatus(ctx, iid, body) {
        return this.r.run(ctx, (s) => App.setInstitutionStatus(s, iid, body.action, body.note));
    }
    // ------------------------------------------------------------------ institution workspace
    workspace(ctx, iid) {
        return this.r.run(ctx, (s) => Mem.workspaceInfo(s, iid));
    }
    overview(ctx, iid) {
        return this.r.run(ctx, (s) => Aca.overview(s, iid));
    }
    profile(ctx, iid, body) {
        return this.r.run(ctx, (s) => Mem.updateProfile(s, iid, body));
    }
    linkOfficial(ctx, iid) {
        return this.r.run(ctx, (s) => Mem.setOfficialAccount(s, iid, true));
    }
    unlinkOfficial(ctx, iid) {
        return this.r.run(ctx, (s) => Mem.setOfficialAccount(s, iid, false));
    }
    audit(ctx, iid, q) {
        return this.r.run(ctx, (s) => Mem.auditLog(s, iid, q.cursor));
    }
    members(ctx, iid) {
        return this.r.run(ctx, (s) => Mem.listMembers(s, iid));
    }
    invite(ctx, iid, body) {
        return this.r.run(ctx, (s) => Mem.inviteMember(s, iid, body));
    }
    reviewMember(ctx, iid, mid, body) {
        return this.r.run(ctx, (s) => Mem.reviewMember(s, iid, mid, body));
    }
    roles(ctx, iid, mid, body) {
        return this.r.run(ctx, (s) => Mem.setMemberRoles(s, iid, mid, body.roles));
    }
    memberStatus(ctx, iid, mid, body) {
        return this.r.run(ctx, (s) => Mem.setMemberStatus(s, iid, mid, body.action, body.note));
    }
    structure(ctx, iid) {
        return this.r.run(ctx, (s) => Aca.structure(s, iid));
    }
    addStructure(ctx, iid, k, body) {
        return this.r.run(ctx, (s) => Aca.saveStructure(s, iid, k, null, body));
    }
    saveStructure(ctx, iid, k, item, body) {
        return this.r.run(ctx, (s) => Aca.saveStructure(s, iid, k, item, body));
    }
    deleteStructure(ctx, iid, k, item) {
        return this.r.run(ctx, (s) => Aca.deleteStructure(s, iid, k, item));
    }
    classes(ctx, iid, q) {
        return this.r.run(ctx, (s) => Aca.listClasses(s, iid, q.year));
    }
    createClass(ctx, iid, body) {
        return this.r.run(ctx, (s) => Aca.createClass(s, iid, body));
    }
    getClass(ctx, iid, cid) {
        return this.r.run(ctx, (s) => Aca.getClass(s, iid, cid));
    }
    updateClass(ctx, iid, cid, body) {
        return this.r.run(ctx, (s) => Aca.updateClass(s, iid, cid, body));
    }
    assignTeacher(ctx, iid, cid, body) {
        return this.r.run(ctx, (s) => Aca.assignTeacher(s, iid, cid, body));
    }
    endAssignment(ctx, iid, cid, item) {
        return this.r.run(ctx, (s) => Aca.endAssignment(s, iid, cid, item));
    }
    /** Multipart: the details as text fields, plus an optional file. */
    addResource(ctx, iid, cid, files, body = {}) {
        const fields = Object.fromEntries(Object.entries(body).filter(([k, v]) => k !== "file" && typeof v === "string" && v !== ""));
        const d = L.resourceSchema.parse(fields);
        const f = doc(files);
        return this.r.run(ctx, (s) => Aca.addResource(s, this.storage, iid, cid, d, f && f.data.length ? f : null));
    }
    deleteResource(ctx, iid, cid, item) {
        return this.r.run(ctx, (s) => Aca.deleteResource(s, this.storage, iid, cid, item));
    }
    announcements(ctx, iid) {
        return this.r.run(ctx, (s) => Aca.listAnnouncements(s, iid));
    }
    announce(ctx, iid, body) {
        return this.r.run(ctx, (s) => Aca.createAnnouncement(s, iid, body));
    }
    deleteAnnouncement(ctx, iid, item) {
        return this.r.run(ctx, (s) => Aca.deleteAnnouncement(s, iid, item));
    }
    students(ctx, iid, q) {
        return this.r.run(ctx, (s) => Stu.listStudents(s, iid, { q: q.q, classId: q.class, cursor: q.cursor }));
    }
    addStudent(ctx, iid, body) {
        return this.r.run(ctx, (s) => Stu.createStudents(s, iid, [body]));
    }
    importStudents(ctx, iid, body) {
        return this.r.run(ctx, (s) => Stu.importStudents(s, iid, body));
    }
    move(ctx, iid, sid, body) {
        return this.r.run(ctx, (s) => Stu.moveStudent(s, iid, sid, body));
    }
    studentStatus(ctx, iid, sid, body) {
        return this.r.run(ctx, (s) => Stu.setStudentStatus(s, iid, sid, body.action));
    }
    studentCode(ctx, iid, sid) {
        return this.r.run(ctx, (s) => Stu.issueEnrollmentCode(s, iid, sid));
    }
    claims(ctx, iid, q) {
        return this.r.run(ctx, (s) => Stu.listClaims(s, iid, { classId: q.class, closed: !!q.closed }));
    }
    decideClaim(ctx, iid, cid, body) {
        return this.r.run(ctx, (s) => Stu.decideClaim(s, iid, cid, body));
    }
    guardians(ctx, iid) {
        return this.r.run(ctx, (s) => Gua.listGuardianLinks(s, iid));
    }
    inviteGuardian(ctx, iid, body) {
        return this.r.run(ctx, (s) => Gua.inviteGuardian(s, iid, body));
    }
    guardianCode(ctx, iid, link) {
        return this.r.run(ctx, (s) => Gua.issueGuardianCode(s, iid, link));
    }
    decideGuardian(ctx, iid, link, body) {
        return this.r.run(ctx, (s) => Gua.decideGuardian(s, iid, link, body));
    }
    revokeGuardian(ctx, iid, link) {
        return this.r.run(ctx, (s) => Gua.revokeGuardian(s, iid, link));
    }
};
exports.InstitutionRoutes = InstitutionRoutes;
__decorate([
    (0, common_1.Get)("institutions"),
    (0, access_1.Allow)("guest"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Query)(new zod_pipe_1.ZodPipe(directoryQ))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], InstitutionRoutes.prototype, "list", null);
__decorate([
    (0, common_1.Get)("institutions/:slug"),
    (0, access_1.Allow)("guest"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("slug", slug)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], InstitutionRoutes.prototype, "publicPage", null);
__decorate([
    (0, common_1.Post)("institutions/:slug/membership-requests"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("slug", slug)),
    __param(2, (0, common_1.Body)(new zod_pipe_1.ZodPipe(L.membershipRequestSchema))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", void 0)
], InstitutionRoutes.prototype, "requestMembership", null);
__decorate([
    (0, common_1.Get)("institutions/:slug/enrollment-options"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("slug", slug)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], InstitutionRoutes.prototype, "enrollmentOptions", null);
__decorate([
    (0, common_1.Post)("institutions/:slug/enrollment-claims"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("slug", slug)),
    __param(2, (0, common_1.Body)(new zod_pipe_1.ZodPipe(L.enrollmentClaimSchema))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", void 0)
], InstitutionRoutes.prototype, "createClaim", null);
__decorate([
    (0, common_1.Get)("me/workspaces"),
    __param(0, (0, access_1.CurrentCtx)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], InstitutionRoutes.prototype, "workspaces", null);
__decorate([
    (0, common_1.Post)("me/memberships/:id"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", id)),
    __param(2, (0, common_1.Body)(new zod_pipe_1.ZodPipe(zod_1.z.object({ action: zod_1.z.enum(["accept", "decline", "cancel", "leave"]) })))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", void 0)
], InstitutionRoutes.prototype, "respondMembership", null);
__decorate([
    (0, common_1.Post)("me/enrollment-claims/:id"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", id)),
    __param(2, (0, common_1.Body)(new zod_pipe_1.ZodPipe(zod_1.z.object({ action: zod_1.z.enum(["answer", "cancel"]), note: zod_1.z.string().trim().max(1000).default("") })))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", void 0)
], InstitutionRoutes.prototype, "updateMyClaim", null);
__decorate([
    (0, common_1.Get)("me/student/:id"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", id)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], InstitutionRoutes.prototype, "studentWorkspace", null);
__decorate([
    (0, common_1.Post)("me/student/:id/guardians"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", id)),
    __param(2, (0, common_1.Body)(new zod_pipe_1.ZodPipe(L.guardianDetailsSchema))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", void 0)
], InstitutionRoutes.prototype, "requestGuardian", null);
__decorate([
    (0, common_1.Post)("me/student/:id/guardians/:link"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", id)),
    __param(2, (0, common_1.Param)("link", id)),
    __param(3, (0, common_1.Body)(new zod_pipe_1.ZodPipe(zod_1.z.object({ consent: zod_1.z.boolean() })))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, Object]),
    __metadata("design:returntype", void 0)
], InstitutionRoutes.prototype, "studentConsent", null);
__decorate([
    (0, common_1.Post)("me/guardian"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Body)(new zod_pipe_1.ZodPipe(L.acceptGuardianSchema))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], InstitutionRoutes.prototype, "acceptGuardian", null);
__decorate([
    (0, common_1.Get)("me/guardian/:id"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", id)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], InstitutionRoutes.prototype, "guardianWorkspace", null);
__decorate([
    (0, common_1.Delete)("me/guardian/:id"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", id)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], InstitutionRoutes.prototype, "leaveGuardian", null);
__decorate([
    (0, common_1.Post)("me/guardian/:id/files"),
    (0, common_1.UseInterceptors)(docForm),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", id)),
    __param(2, (0, common_1.UploadedFiles)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", void 0)
], InstitutionRoutes.prototype, "guardianFile", null);
__decorate([
    (0, common_1.Get)("private-files/:id"),
    (0, envelope_1.Raw)(),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", id)),
    __param(2, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", Promise)
], InstitutionRoutes.prototype, "privateFile", null);
__decorate([
    (0, common_1.Post)("institution-applications"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Body)(new zod_pipe_1.ZodPipe(zod_1.z.object({ institutionSlug: zod_1.z.string().min(1).max(160).regex(/^[a-z0-9-]+$/, "Unknown institution.").optional() })))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], InstitutionRoutes.prototype, "createApplication", null);
__decorate([
    (0, common_1.Get)("institution-applications/:id"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", id)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], InstitutionRoutes.prototype, "getApplication", null);
__decorate([
    (0, common_1.Patch)("institution-applications/:id"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", id)),
    __param(2, (0, common_1.Body)(new zod_pipe_1.ZodPipe(L.applicationDraftSchema))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", void 0)
], InstitutionRoutes.prototype, "updateApplication", null);
__decorate([
    (0, common_1.Post)("institution-applications/:id/submit"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", id)),
    __param(2, (0, common_1.Body)(new zod_pipe_1.ZodPipe(L.submitSchema))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", void 0)
], InstitutionRoutes.prototype, "submit", null);
__decorate([
    (0, common_1.Post)("institution-applications/:id/withdraw"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", id)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], InstitutionRoutes.prototype, "withdraw", null);
__decorate([
    (0, common_1.Post)("institution-applications/:id/files"),
    (0, common_1.UseInterceptors)(docForm),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", id)),
    __param(2, (0, common_1.UploadedFiles)()),
    __param(3, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object, Object]),
    __metadata("design:returntype", void 0)
], InstitutionRoutes.prototype, "addEvidence", null);
__decorate([
    (0, common_1.Delete)("institution-applications/:id/files/:file"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", id)),
    __param(2, (0, common_1.Param)("file", id)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String]),
    __metadata("design:returntype", void 0)
], InstitutionRoutes.prototype, "removeEvidence", null);
__decorate([
    (0, common_1.Get)("platform/applications"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Query)(new zod_pipe_1.ZodPipe(queueQ))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], InstitutionRoutes.prototype, "queue", null);
__decorate([
    (0, common_1.Post)("platform/applications/:id/assign"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", id)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], InstitutionRoutes.prototype, "assign", null);
__decorate([
    (0, common_1.Post)("platform/applications/:id/note"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", id)),
    __param(2, (0, common_1.Body)(new zod_pipe_1.ZodPipe(L.reviewNoteSchema))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", void 0)
], InstitutionRoutes.prototype, "note", null);
__decorate([
    (0, common_1.Post)("platform/applications/:id/request-info"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", id)),
    __param(2, (0, common_1.Body)(new zod_pipe_1.ZodPipe(L.reviewNoteSchema))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", void 0)
], InstitutionRoutes.prototype, "requestInfo", null);
__decorate([
    (0, common_1.Post)("platform/applications/:id/reject"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", id)),
    __param(2, (0, common_1.Body)(new zod_pipe_1.ZodPipe(L.reviewNoteSchema))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", void 0)
], InstitutionRoutes.prototype, "reject", null);
__decorate([
    (0, common_1.Post)("platform/applications/:id/approve"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", id)),
    __param(2, (0, common_1.Body)(new zod_pipe_1.ZodPipe(L.approveApplicationSchema))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", void 0)
], InstitutionRoutes.prototype, "approve", null);
__decorate([
    (0, common_1.Get)("platform/institutions"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Query)(new zod_pipe_1.ZodPipe(platformStatusQ))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], InstitutionRoutes.prototype, "platformInstitutions", null);
__decorate([
    (0, common_1.Post)("platform/institutions/:id/status"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", id)),
    __param(2, (0, common_1.Body)(new zod_pipe_1.ZodPipe(statusBody))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", void 0)
], InstitutionRoutes.prototype, "setStatus", null);
__decorate([
    (0, common_1.Get)(W),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", id)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], InstitutionRoutes.prototype, "workspace", null);
__decorate([
    (0, common_1.Get)(`${W}/overview`),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", id)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], InstitutionRoutes.prototype, "overview", null);
__decorate([
    (0, common_1.Patch)(`${W}/profile`),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", id)),
    __param(2, (0, common_1.Body)(new zod_pipe_1.ZodPipe(L.institutionProfileSchema))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", void 0)
], InstitutionRoutes.prototype, "profile", null);
__decorate([
    (0, common_1.Put)(`${W}/official-account`),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", id)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], InstitutionRoutes.prototype, "linkOfficial", null);
__decorate([
    (0, common_1.Delete)(`${W}/official-account`),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", id)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], InstitutionRoutes.prototype, "unlinkOfficial", null);
__decorate([
    (0, common_1.Get)(`${W}/audit`),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", id)),
    __param(2, (0, common_1.Query)(new zod_pipe_1.ZodPipe(zod_1.z.object({ cursor: zod_1.z.string().datetime().optional() })))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", void 0)
], InstitutionRoutes.prototype, "audit", null);
__decorate([
    (0, common_1.Get)(`${W}/members`),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", id)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], InstitutionRoutes.prototype, "members", null);
__decorate([
    (0, common_1.Post)(`${W}/members`),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", id)),
    __param(2, (0, common_1.Body)(new zod_pipe_1.ZodPipe(L.inviteMemberSchema))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", void 0)
], InstitutionRoutes.prototype, "invite", null);
__decorate([
    (0, common_1.Post)(`${W}/members/:member/review`),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", id)),
    __param(2, (0, common_1.Param)("member", id)),
    __param(3, (0, common_1.Body)(new zod_pipe_1.ZodPipe(L.reviewMemberSchema))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, Object]),
    __metadata("design:returntype", void 0)
], InstitutionRoutes.prototype, "reviewMember", null);
__decorate([
    (0, common_1.Put)(`${W}/members/:member/roles`),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", id)),
    __param(2, (0, common_1.Param)("member", id)),
    __param(3, (0, common_1.Body)(new zod_pipe_1.ZodPipe(L.memberRolesSchema))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, Object]),
    __metadata("design:returntype", void 0)
], InstitutionRoutes.prototype, "roles", null);
__decorate([
    (0, common_1.Post)(`${W}/members/:member/status`),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", id)),
    __param(2, (0, common_1.Param)("member", id)),
    __param(3, (0, common_1.Body)(new zod_pipe_1.ZodPipe(L.memberStatusSchema))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, Object]),
    __metadata("design:returntype", void 0)
], InstitutionRoutes.prototype, "memberStatus", null);
__decorate([
    (0, common_1.Get)(`${W}/structure`),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", id)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], InstitutionRoutes.prototype, "structure", null);
__decorate([
    (0, common_1.Post)(`${W}/structure/:kind`),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", id)),
    __param(2, (0, common_1.Param)("kind", kind)),
    __param(3, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, Object]),
    __metadata("design:returntype", void 0)
], InstitutionRoutes.prototype, "addStructure", null);
__decorate([
    (0, common_1.Put)(`${W}/structure/:kind/:item`),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", id)),
    __param(2, (0, common_1.Param)("kind", kind)),
    __param(3, (0, common_1.Param)("item", id)),
    __param(4, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, String, Object]),
    __metadata("design:returntype", void 0)
], InstitutionRoutes.prototype, "saveStructure", null);
__decorate([
    (0, common_1.Delete)(`${W}/structure/:kind/:item`),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", id)),
    __param(2, (0, common_1.Param)("kind", kind)),
    __param(3, (0, common_1.Param)("item", id)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, String]),
    __metadata("design:returntype", void 0)
], InstitutionRoutes.prototype, "deleteStructure", null);
__decorate([
    (0, common_1.Get)(`${W}/classes`),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", id)),
    __param(2, (0, common_1.Query)(new zod_pipe_1.ZodPipe(zod_1.z.object({ year: schemas_1.idSchema.optional() })))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", void 0)
], InstitutionRoutes.prototype, "classes", null);
__decorate([
    (0, common_1.Post)(`${W}/classes`),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", id)),
    __param(2, (0, common_1.Body)(new zod_pipe_1.ZodPipe(L.createClassSchema))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", void 0)
], InstitutionRoutes.prototype, "createClass", null);
__decorate([
    (0, common_1.Get)(`${W}/classes/:class`),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", id)),
    __param(2, (0, common_1.Param)("class", id)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String]),
    __metadata("design:returntype", void 0)
], InstitutionRoutes.prototype, "getClass", null);
__decorate([
    (0, common_1.Patch)(`${W}/classes/:class`),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", id)),
    __param(2, (0, common_1.Param)("class", id)),
    __param(3, (0, common_1.Body)(new zod_pipe_1.ZodPipe(L.updateClassSchema))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, Object]),
    __metadata("design:returntype", void 0)
], InstitutionRoutes.prototype, "updateClass", null);
__decorate([
    (0, common_1.Post)(`${W}/classes/:class/teachers`),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", id)),
    __param(2, (0, common_1.Param)("class", id)),
    __param(3, (0, common_1.Body)(new zod_pipe_1.ZodPipe(L.assignTeacherSchema))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, Object]),
    __metadata("design:returntype", void 0)
], InstitutionRoutes.prototype, "assignTeacher", null);
__decorate([
    (0, common_1.Delete)(`${W}/classes/:class/teachers/:item`),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", id)),
    __param(2, (0, common_1.Param)("class", id)),
    __param(3, (0, common_1.Param)("item", id)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, String]),
    __metadata("design:returntype", void 0)
], InstitutionRoutes.prototype, "endAssignment", null);
__decorate([
    (0, common_1.Post)(`${W}/classes/:class/resources`),
    (0, common_1.UseInterceptors)(docForm),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", id)),
    __param(2, (0, common_1.Param)("class", id)),
    __param(3, (0, common_1.UploadedFiles)()),
    __param(4, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, Object, Object]),
    __metadata("design:returntype", void 0)
], InstitutionRoutes.prototype, "addResource", null);
__decorate([
    (0, common_1.Delete)(`${W}/classes/:class/resources/:item`),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", id)),
    __param(2, (0, common_1.Param)("class", id)),
    __param(3, (0, common_1.Param)("item", id)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, String]),
    __metadata("design:returntype", void 0)
], InstitutionRoutes.prototype, "deleteResource", null);
__decorate([
    (0, common_1.Get)(`${W}/announcements`),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", id)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], InstitutionRoutes.prototype, "announcements", null);
__decorate([
    (0, common_1.Post)(`${W}/announcements`),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", id)),
    __param(2, (0, common_1.Body)(new zod_pipe_1.ZodPipe(L.announcementSchema))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", void 0)
], InstitutionRoutes.prototype, "announce", null);
__decorate([
    (0, common_1.Delete)(`${W}/announcements/:item`),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", id)),
    __param(2, (0, common_1.Param)("item", id)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String]),
    __metadata("design:returntype", void 0)
], InstitutionRoutes.prototype, "deleteAnnouncement", null);
__decorate([
    (0, common_1.Get)(`${W}/students`),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", id)),
    __param(2, (0, common_1.Query)(new zod_pipe_1.ZodPipe(studentsQ))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", void 0)
], InstitutionRoutes.prototype, "students", null);
__decorate([
    (0, common_1.Post)(`${W}/students`),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", id)),
    __param(2, (0, common_1.Body)(new zod_pipe_1.ZodPipe(L.studentSchema))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", void 0)
], InstitutionRoutes.prototype, "addStudent", null);
__decorate([
    (0, common_1.Post)(`${W}/students/import`),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", id)),
    __param(2, (0, common_1.Body)(new zod_pipe_1.ZodPipe(L.importStudentsSchema))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", void 0)
], InstitutionRoutes.prototype, "importStudents", null);
__decorate([
    (0, common_1.Post)(`${W}/students/:student/move`),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", id)),
    __param(2, (0, common_1.Param)("student", id)),
    __param(3, (0, common_1.Body)(new zod_pipe_1.ZodPipe(L.moveStudentSchema))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, Object]),
    __metadata("design:returntype", void 0)
], InstitutionRoutes.prototype, "move", null);
__decorate([
    (0, common_1.Post)(`${W}/students/:student/status`),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", id)),
    __param(2, (0, common_1.Param)("student", id)),
    __param(3, (0, common_1.Body)(new zod_pipe_1.ZodPipe(zod_1.z.object({ action: zod_1.z.enum(["suspend", "reactivate", "withdraw", "unlink"]) })))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, Object]),
    __metadata("design:returntype", void 0)
], InstitutionRoutes.prototype, "studentStatus", null);
__decorate([
    (0, common_1.Post)(`${W}/students/:student/code`),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", id)),
    __param(2, (0, common_1.Param)("student", id)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String]),
    __metadata("design:returntype", void 0)
], InstitutionRoutes.prototype, "studentCode", null);
__decorate([
    (0, common_1.Get)(`${W}/enrollment`),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", id)),
    __param(2, (0, common_1.Query)(new zod_pipe_1.ZodPipe(enrollmentQ))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", void 0)
], InstitutionRoutes.prototype, "claims", null);
__decorate([
    (0, common_1.Post)(`${W}/enrollment/:claim`),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", id)),
    __param(2, (0, common_1.Param)("claim", id)),
    __param(3, (0, common_1.Body)(new zod_pipe_1.ZodPipe(L.decideClaimSchema))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, Object]),
    __metadata("design:returntype", void 0)
], InstitutionRoutes.prototype, "decideClaim", null);
__decorate([
    (0, common_1.Get)(`${W}/guardians`),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", id)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], InstitutionRoutes.prototype, "guardians", null);
__decorate([
    (0, common_1.Post)(`${W}/guardians`),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", id)),
    __param(2, (0, common_1.Body)(new zod_pipe_1.ZodPipe(L.guardianDetailsSchema.and(zod_1.z.object({ studentId: schemas_1.idSchema }))))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", void 0)
], InstitutionRoutes.prototype, "inviteGuardian", null);
__decorate([
    (0, common_1.Post)(`${W}/guardians/:link/code`),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", id)),
    __param(2, (0, common_1.Param)("link", id)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String]),
    __metadata("design:returntype", void 0)
], InstitutionRoutes.prototype, "guardianCode", null);
__decorate([
    (0, common_1.Post)(`${W}/guardians/:link/decision`),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", id)),
    __param(2, (0, common_1.Param)("link", id)),
    __param(3, (0, common_1.Body)(new zod_pipe_1.ZodPipe(L.decideGuardianSchema))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, Object]),
    __metadata("design:returntype", void 0)
], InstitutionRoutes.prototype, "decideGuardian", null);
__decorate([
    (0, common_1.Delete)(`${W}/guardians/:link`),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Param)("id", id)),
    __param(2, (0, common_1.Param)("link", id)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String]),
    __metadata("design:returntype", void 0)
], InstitutionRoutes.prototype, "revokeGuardian", null);
exports.InstitutionRoutes = InstitutionRoutes = __decorate([
    (0, common_1.Controller)(),
    __param(0, (0, common_1.Inject)(scope_1.Runner)),
    __param(1, (0, common_1.Inject)(storage_1.STORAGE)),
    __metadata("design:paramtypes", [scope_1.Runner, Object])
], InstitutionRoutes);
//# sourceMappingURL=institutions.controller.js.map