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
var AppModule_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.AppModule = exports.BEFORE_SHUTDOWN = exports.SHUTDOWN = void 0;
const common_1 = require("@nestjs/common");
const core_1 = require("@nestjs/core");
const envelope_1 = require("./common/envelope");
const access_1 = require("./auth/access");
const health_controller_1 = require("./health/health.controller");
const probes_1 = require("./infra/probes");
const accounts_controller_1 = require("./accounts/accounts.controller");
const accounts_service_1 = require("./accounts/accounts.service");
const consent_service_1 = require("./accounts/consent.service");
const app_tokens_1 = require("./app.tokens");
const auth_controller_1 = require("./auth/auth.controller");
const core_controller_1 = require("./social/routes/core.controller");
const posts_controller_1 = require("./social/routes/posts.controller");
const users_controller_1 = require("./social/routes/users.controller");
const search_messages_controller_1 = require("./social/routes/search-messages.controller");
const scope_1 = require("./social/scope");
const collections_controller_1 = require("./social/routes/collections.controller");
const media_controller_1 = require("./social/routes/media.controller");
const storage_1 = require("./social/storage");
const institutions_controller_1 = require("./institutions/institutions.controller");
const push_controller_1 = require("./push/push.controller");
const education_controller_1 = require("./accounts/education.controller");
const transport_1 = require("./push/transport");
const rate_limit_1 = require("./auth/rate-limit");
const sessions_service_1 = require("./auth/sessions.service");
const store_1 = require("./auth/store");
const viewer_1 = require("./auth/viewer");
const workos_1 = require("./auth/workos");
exports.SHUTDOWN = Symbol("SHUTDOWN");
exports.BEFORE_SHUTDOWN = Symbol("BEFORE_SHUTDOWN");
/** Closes connections (database pool, Valkey) when the app shuts down. */
let Shutdown = class Shutdown {
    steps;
    early;
    constructor(steps, early) {
        this.steps = steps;
        this.early = early;
    }
    /** Before the HTTP server stops: it waits for every open connection, live updates included. */
    async beforeApplicationShutdown() {
        await Promise.allSettled(this.early.map((step) => step()));
    }
    async onApplicationShutdown() {
        await Promise.allSettled(this.steps.map((step) => step()));
    }
};
Shutdown = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, common_1.Inject)(exports.SHUTDOWN)),
    __param(1, (0, common_1.Inject)(exports.BEFORE_SHUTDOWN)),
    __metadata("design:paramtypes", [Array,
        Array])
], Shutdown);
function accountsParts(deps) {
    return {
        controllers: [auth_controller_1.AuthController, accounts_controller_1.OnboardingController, accounts_controller_1.AccountController, accounts_controller_1.ConsentController, core_controller_1.CoreRoutes, posts_controller_1.PostRoutes, users_controller_1.UserRoutes, search_messages_controller_1.SearchRoutes, search_messages_controller_1.MessageRoutes, collections_controller_1.CollectionRoutes, media_controller_1.MediaRoutes, institutions_controller_1.InstitutionRoutes, push_controller_1.PushRoutes, education_controller_1.EducationRoutes],
        providers: [
            { provide: app_tokens_1.AUTH_CONFIG, useValue: deps.auth },
            { provide: app_tokens_1.DB, useValue: deps.db },
            { provide: app_tokens_1.WORKSPACE_ID, useValue: deps.workspaceId },
            { provide: store_1.STORE, useValue: deps.store },
            { provide: workos_1.WORKOS, useValue: deps.workos },
            { provide: app_tokens_1.CLOCK, useValue: deps.clock ?? Date.now },
            { provide: storage_1.STORAGE, useValue: deps.storage },
            { provide: transport_1.PUSH_CONFIG, useValue: deps.push ?? { webPush: null, expoAccessToken: null } },
            rate_limit_1.RateLimiter,
            sessions_service_1.SessionService,
            viewer_1.ViewerService,
            accounts_service_1.AccountsService,
            consent_service_1.ConsentService,
            scope_1.Runner,
        ],
    };
}
/**
 * The root module. Dependencies come in from outside (main.ts in production, fakes in tests), so
 * nothing here opens a connection by itself. Every provider is injected by an explicit token.
 */
let AppModule = AppModule_1 = class AppModule {
    static register(deps) {
        const accounts = deps.accounts ? accountsParts(deps.accounts) : { controllers: [], providers: [] };
        return {
            module: AppModule_1,
            controllers: [health_controller_1.HealthController, ...(accounts.controllers ?? [])],
            providers: [
                { provide: probes_1.PROBES, useValue: deps.probes },
                { provide: exports.SHUTDOWN, useValue: deps.shutdown ?? [] },
                { provide: exports.BEFORE_SHUTDOWN, useValue: deps.beforeShutdown ?? [] },
                Shutdown,
                { provide: core_1.APP_FILTER, useClass: envelope_1.ErrorFilter },
                { provide: core_1.APP_INTERCEPTOR, useClass: envelope_1.EnvelopeInterceptor },
                { provide: core_1.APP_GUARD, useClass: access_1.AccessGuard },
                ...(accounts.providers ?? []),
            ],
        };
    }
};
exports.AppModule = AppModule;
exports.AppModule = AppModule = AppModule_1 = __decorate([
    (0, common_1.Module)({})
], AppModule);
//# sourceMappingURL=app.module.js.map