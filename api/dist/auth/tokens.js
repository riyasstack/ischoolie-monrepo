"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.hashHumanCode = exports.normalizeHumanCode = exports.newId = exports.isPkceVerifier = exports.isPkceChallenge = exports.pkceChallenge = exports.hashToken = exports.newToken = void 0;
exports.newHumanCode = newHumanCode;
/**
 * Random secrets and their hashes. Only hashes are ever stored: a copy of the database can't be
 * used to sign in as anyone.
 */
const node_crypto_1 = require("node:crypto");
/** 256 random bits, URL-safe: session tokens, one-time codes, sign-in state. */
const newToken = () => (0, node_crypto_1.randomBytes)(32).toString("base64url");
exports.newToken = newToken;
/** The stored form of a token or code. */
const hashToken = (value) => (0, node_crypto_1.createHash)("sha256").update(value, "utf8").digest("base64url");
exports.hashToken = hashToken;
/** PKCE (S256): the challenge an app sent at the start must match the verifier it sends at the end. */
const pkceChallenge = (verifier) => (0, node_crypto_1.createHash)("sha256").update(verifier, "ascii").digest("base64url");
exports.pkceChallenge = pkceChallenge;
const isPkceChallenge = (s) => /^[A-Za-z0-9_-]{43}$/.test(s);
exports.isPkceChallenge = isPkceChallenge;
const isPkceVerifier = (s) => /^[A-Za-z0-9._~-]{43,128}$/.test(s);
exports.isPkceVerifier = isPkceVerifier;
/** Ids for new rows. */
const newId = () => (0, node_crypto_1.randomUUID)();
exports.newId = newId;
/** Codes a person types: 12 characters without look-alikes (0/O, 1/I/L), shown as XXXX-XXXX-XXXX. */
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
function newHumanCode() {
    const bytes = (0, node_crypto_1.randomBytes)(12);
    const raw = Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join("");
    return raw.match(/.{4}/g).join("-");
}
const normalizeHumanCode = (s) => s.toUpperCase().replace(/[^A-Z0-9]/g, "");
exports.normalizeHumanCode = normalizeHumanCode;
const hashHumanCode = (s) => (0, exports.hashToken)(`code:${(0, exports.normalizeHumanCode)(s)}`);
exports.hashHumanCode = hashHumanCode;
//# sourceMappingURL=tokens.js.map