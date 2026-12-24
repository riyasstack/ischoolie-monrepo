"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CLOCK = exports.WORKSPACE_ID = exports.AUTH_CONFIG = exports.DB = void 0;
/** Injection tokens for things created outside Nest (in main.ts, or by tests). */
exports.DB = Symbol("DB");
exports.AUTH_CONFIG = Symbol("AUTH_CONFIG");
/** The live workspace's id (rls.live_workspace_id()), resolved once at startup. */
exports.WORKSPACE_ID = Symbol("WORKSPACE_ID");
/** Milliseconds since 1970; tests move time forward. */
exports.CLOCK = Symbol("CLOCK");
//# sourceMappingURL=app.tokens.js.map