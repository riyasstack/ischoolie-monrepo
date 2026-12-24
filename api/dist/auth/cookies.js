"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.clearSignInCookie = exports.setSignInCookie = exports.clearSessionCookie = exports.setSessionCookie = exports.SIGN_IN_COOKIE = exports.SESSION_COOKIE = void 0;
exports.readCookie = readCookie;
exports.bearerToken = bearerToken;
exports.SESSION_COOKIE = "__Host-isc_session";
exports.SIGN_IN_COOKIE = "__Host-isc_signin";
const base = { httpOnly: true, secure: true, path: "/" };
function readCookie(req, name) {
    const header = req.headers.cookie;
    if (!header)
        return null;
    for (const part of header.split(";")) {
        const i = part.indexOf("=");
        if (i < 0)
            continue;
        if (part.slice(0, i).trim() === name) {
            const value = part.slice(i + 1).trim();
            return /^[A-Za-z0-9_-]{20,200}$/.test(value) ? value : null;
        }
    }
    return null;
}
const setSessionCookie = (res, token, maxAgeMs) => res.cookie(exports.SESSION_COOKIE, token, { ...base, sameSite: "strict", maxAge: maxAgeMs });
exports.setSessionCookie = setSessionCookie;
const clearSessionCookie = (res) => res.clearCookie(exports.SESSION_COOKIE, { ...base, sameSite: "strict" });
exports.clearSessionCookie = clearSessionCookie;
const setSignInCookie = (res, state, maxAgeMs) => res.cookie(exports.SIGN_IN_COOKIE, state, { ...base, sameSite: "lax", maxAge: maxAgeMs });
exports.setSignInCookie = setSignInCookie;
const clearSignInCookie = (res) => res.clearCookie(exports.SIGN_IN_COOKIE, { ...base, sameSite: "lax" });
exports.clearSignInCookie = clearSignInCookie;
/** The session token an app sends: Authorization: Bearer <token>. */
function bearerToken(req) {
    return /^Bearer ([A-Za-z0-9_-]{20,200})$/.exec(req.headers.authorization ?? "")?.[1] ?? null;
}
//# sourceMappingURL=cookies.js.map