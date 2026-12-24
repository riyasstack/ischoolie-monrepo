"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ConsentController = exports.AccountController = exports.OnboardingController = void 0;
/**
 * /v1/onboarding, /v1/account/age and /v1/consent. Each route checks the viewer's stage on the
 * server first (rule 2); the database's row-level security checks again underneath.
 */
const common_1 = require("@nestjs/common");
const zod_1 = require("zod");
const zod_pipe_1 = require("../common/zod.pipe");
const viewer_1 = require("../auth/viewer");
const access_1 = require("../auth/access");
const age_1 = require("./age");
const accounts_service_1 = require("./accounts.service");
const consent_service_1 = require("./consent.service");
const birthDate = zod_1.z.string().max(10);
const onboardingBody = zod_1.z.strictObject({ handle: zod_1.z.string().min(1).max(30), displayName: zod_1.z.string().max(100), birthDate });
const handleQuery = zod_1.z.strictObject({ handle: zod_1.z.string().max(30).default("") });
const ageBody = zod_1.z.strictObject({ birthDate });
const acceptBody = zod_1.z.strictObject({ code: zod_1.z.string().min(12).max(20), relationship: zod_1.z.enum(consent_service_1.RELATIONSHIPS) });
const withdrawBody = zod_1.z.strictObject({ childId: zod_1.z.string().min(1).max(64) });
let OnboardingController = class OnboardingController {
    viewers;
    accounts;
    constructor(viewers, accounts) {
        this.viewers = viewers;
        this.accounts = accounts;
    }
    /** What the onboarding form starts with. */
    async get(req) {
        const v = await this.viewers.require(req, "onboarding");
        return { email: v.session.email, emailVerified: v.session.emailVerified, suggestion: { displayName: v.session.name, handle: "" } };
    }
    async handle(req, q) {
        await this.viewers.require(req, "onboarding");
        return this.accounts.handleAvailable(q.handle);
    }
    async create(req, body) {
        const v = await this.viewers.require(req, "onboarding");
        return this.accounts.onboard(v, body);
    }
};
exports.OnboardingController = OnboardingController;
__decorate([
    (0, common_1.Get)(),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], OnboardingController.prototype, "get", null);
__decorate([
    (0, common_1.Get)("handle"),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Query)(new zod_pipe_1.ZodPipe(handleQuery))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], OnboardingController.prototype, "handle", null);
__decorate([
    (0, common_1.Post)(),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)(new zod_pipe_1.ZodPipe(onboardingBody))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], OnboardingController.prototype, "create", null);
exports.OnboardingController = OnboardingController = __decorate([
    (0, common_1.Controller)("onboarding"),
    (0, access_1.Allow)("public"),
    __param(0, (0, common_1.Inject)(viewer_1.ViewerService)),
    __param(1, (0, common_1.Inject)(accounts_service_1.AccountsService)),
    __metadata("design:paramtypes", [viewer_1.ViewerService,
        accounts_service_1.AccountsService])
], OnboardingController);
let AccountController = class AccountController {
    viewers;
    accounts;
    constructor(viewers, accounts) {
        this.viewers = viewers;
        this.accounts = accounts;
    }
    async age(req, body) {
        const v = await this.viewers.require(req, "needs_age");
        return this.accounts.recordAge(v.profile.id, body.birthDate);
    }
};
exports.AccountController = AccountController;
__decorate([
    (0, common_1.Post)("age"),
    (0, common_1.HttpCode)(200),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)(new zod_pipe_1.ZodPipe(ageBody))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], AccountController.prototype, "age", null);
exports.AccountController = AccountController = __decorate([
    (0, common_1.Controller)("account"),
    (0, access_1.Allow)("public"),
    __param(0, (0, common_1.Inject)(viewer_1.ViewerService)),
    __param(1, (0, common_1.Inject)(accounts_service_1.AccountsService)),
    __metadata("design:paramtypes", [viewer_1.ViewerService,
        accounts_service_1.AccountsService])
], AccountController);
let ConsentController = class ConsentController {
    viewers;
    consent;
    constructor(viewers, consent) {
        this.viewers = viewers;
        this.consent = consent;
    }
    async overview(req) {
        const v = await this.viewers.require(req, "locked", "member");
        return this.consent.overview(v.profile.id, v.profile.age !== null && v.profile.age < age_1.ADULT_AGE);
    }
    /** A locked member (13-17) makes a code for their parent or guardian. */
    async code(req) {
        const v = await this.viewers.require(req, "locked");
        return this.consent.createCode(v.profile.id);
    }
    /** An adult member enters a child's code. */
    async accept(req, body) {
        const v = await this.viewers.member(req);
        return this.consent.accept(v, body.code, body.relationship);
    }
    async withdraw(req, body) {
        const v = await this.viewers.member(req);
        return this.consent.withdraw(v.profile.id, body.childId);
    }
};
exports.ConsentController = ConsentController;
__decorate([
    (0, common_1.Get)(),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], ConsentController.prototype, "overview", null);
__decorate([
    (0, common_1.Post)("code"),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], ConsentController.prototype, "code", null);
__decorate([
    (0, common_1.Post)("accept"),
    (0, common_1.HttpCode)(200),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)(new zod_pipe_1.ZodPipe(acceptBody))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], ConsentController.prototype, "accept", null);
__decorate([
    (0, common_1.Post)("withdraw"),
    (0, common_1.HttpCode)(200),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)(new zod_pipe_1.ZodPipe(withdrawBody))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], ConsentController.prototype, "withdraw", null);
exports.ConsentController = ConsentController = __decorate([
    (0, common_1.Controller)("consent"),
    (0, access_1.Allow)("public"),
    __param(0, (0, common_1.Inject)(viewer_1.ViewerService)),
    __param(1, (0, common_1.Inject)(consent_service_1.ConsentService)),
    __metadata("design:paramtypes", [viewer_1.ViewerService,
        consent_service_1.ConsentService])
], ConsentController);
//# sourceMappingURL=accounts.controller.js.map