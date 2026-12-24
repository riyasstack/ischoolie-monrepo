"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.WorkosClient = exports.WORKOS = void 0;
/**
 * WorkOS AuthKit proves who someone is, and nothing more: memberships and roles live only in our
 * database. This is the only place that talks to WorkOS; tests use a fake with the same shape.
 */
const node_1 = require("@workos-inc/node");
exports.WORKOS = Symbol("WORKOS");
/** The WorkOS session id is the "sid" claim of the access token WorkOS just issued to us. */
function sessionIdOf(accessToken) {
    try {
        const payload = JSON.parse(Buffer.from(accessToken.split(".")[1] ?? "", "base64url").toString("utf8"));
        return typeof payload.sid === "string" ? payload.sid : null;
    }
    catch {
        return null;
    }
}
class WorkosClient {
    config;
    workos;
    constructor(config) {
        this.config = config;
        this.workos = new node_1.WorkOS(config.apiKey, { clientId: config.clientId });
    }
    authorizationUrl(input) {
        return this.workos.userManagement.getAuthorizationUrl({
            provider: "authkit",
            clientId: this.config.clientId,
            redirectUri: this.config.redirectUri,
            state: input.state,
            codeChallenge: input.codeChallenge,
            codeChallengeMethod: "S256",
            ...(input.screenHint ? { screenHint: input.screenHint } : {}),
            // Forces a fresh sign-in when the last one is older than this (password changes).
            ...(input.maxAgeSeconds ? { maxAge: input.maxAgeSeconds } : {}),
            ...(input.loginHint ? { loginHint: input.loginHint } : {}),
        });
    }
    async authenticate(code, codeVerifier) {
        const r = await this.workos.userManagement.authenticateWithCode({ clientId: this.config.clientId, code, codeVerifier });
        const u = r.user;
        return {
            id: u.id,
            email: u.email,
            emailVerified: u.emailVerified,
            name: [u.firstName, u.lastName].filter(Boolean).join(" ") || u.name || "",
            sessionId: sessionIdOf(r.accessToken),
        };
    }
    async sessionRevoked(userId, sessionId) {
        const { data } = await this.workos.userManagement.listSessions(userId, { limit: 100 });
        // As the old app: only an explicit revocation (sign-out, password reset) ends ours. WorkOS's own
        // expiry follows its dashboard settings, not ours, and a session missing from the first 100
        // is not evidence of anything.
        return data.some((x) => x.id === sessionId && x.status === "revoked");
    }
    logoutUrl(sessionId, returnTo) {
        return this.workos.userManagement.getLogoutUrl({ sessionId, returnTo });
    }
    async passwordResetUrl(email) {
        return (await this.workos.userManagement.createPasswordReset({ email })).passwordResetUrl;
    }
}
exports.WorkosClient = WorkosClient;
//# sourceMappingURL=workos.js.map