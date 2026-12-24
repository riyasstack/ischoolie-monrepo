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
exports.EducationRoutes = void 0;
/**
 * The welcome step (docs/WELCOME.md). Members only: it comes after the name, date of birth and,
 * for under-18s, a guardian's approval.
 *
 *   GET /v1/me/education   your answers (role null until you've given them)
 *   PUT /v1/me/education   give or change them: role required, the rest optional
 */
const common_1 = require("@nestjs/common");
const education_1 = require("@ischoolie/shared/education");
const access_1 = require("../auth/access");
const zod_pipe_1 = require("../common/zod.pipe");
const scope_1 = require("../social/scope");
const education_2 = require("./education");
let EducationRoutes = class EducationRoutes {
    r;
    constructor(r) {
        this.r = r;
    }
    get(ctx) {
        return this.r.run(ctx, (s) => (0, education_2.getEducation)(s));
    }
    save(ctx, body) {
        return this.r.run(ctx, (s) => (0, education_2.saveEducation)(s, body));
    }
};
exports.EducationRoutes = EducationRoutes;
__decorate([
    (0, common_1.Get)(),
    (0, access_1.Allow)("member"),
    __param(0, (0, access_1.CurrentCtx)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], EducationRoutes.prototype, "get", null);
__decorate([
    (0, common_1.Put)(),
    (0, access_1.Allow)("member"),
    __param(0, (0, access_1.CurrentCtx)()),
    __param(1, (0, common_1.Body)(new zod_pipe_1.ZodPipe(education_1.educationSchema))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], EducationRoutes.prototype, "save", null);
exports.EducationRoutes = EducationRoutes = __decorate([
    (0, common_1.Controller)("me/education"),
    __param(0, (0, common_1.Inject)(scope_1.Runner)),
    __metadata("design:paramtypes", [scope_1.Runner])
], EducationRoutes);
//# sourceMappingURL=education.controller.js.map