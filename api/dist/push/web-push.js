"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.encryptForBrowser = encryptForBrowser;
exports.vapidAuthorization = vapidAuthorization;
exports.newVapidKeys = newVapidKeys;
exports.vapidKeysMatch = vapidKeysMatch;
exports.isPushService = isPushService;
/**
 * Browser push without a library: the message is encrypted for one browser (RFC 8291, with the
 * "aes128gcm" content coding of RFC 8188) and the request is signed with the server's key (VAPID,
 * RFC 8292). Only Node's own crypto. Checked byte for byte against the worked example in
 * RFC 8291 section 5 (test/push.test.ts).
 */
const node_crypto_1 = require("node:crypto");
const b64u = (b) => b.toString("base64url");
const unb64u = (s) => Buffer.from(s, "base64url");
const hmac = (key, data) => (0, node_crypto_1.createHmac)("sha256", key).update(data).digest();
/** HKDF-SHA-256 (RFC 5869) with a single block of output: all Web Push needs (at most 32 bytes). */
const hkdf = (salt, ikm, info, length) => hmac(hmac(salt, ikm), Buffer.concat([info, Buffer.from([1])])).subarray(0, length);
/** One record of 4096 bytes holds the whole message; ours are a few hundred bytes. */
const RECORD_SIZE = 4096;
/** Push services take bodies up to 4 KB; the header and tag add about 100 bytes. */
const MAX_PLAINTEXT = 3000;
/**
 * Encrypts a push message for the browser holding these keys. The body is the RFC 8188 header
 * (salt, record size, the sender's one-time public key) and one encrypted record. `fixed` is for
 * the RFC's test vector only: normally the salt and the one-time key are new for every message.
 */
function encryptForBrowser(plaintext, keys, fixed) {
    const receiverPublic = unb64u(keys.p256dh);
    const authSecret = unb64u(keys.auth);
    if (receiverPublic.length !== 65 || receiverPublic[0] !== 4 || authSecret.length !== 16)
        throw new Error("Invalid browser push keys");
    if (plaintext.length > MAX_PLAINTEXT)
        throw new Error("Push message too long");
    const ecdh = (0, node_crypto_1.createECDH)("prime256v1");
    if (fixed)
        ecdh.setPrivateKey(fixed.senderPrivateKey);
    else
        ecdh.generateKeys();
    const senderPublic = ecdh.getPublicKey();
    // Throws unless the browser's key is a point on P-256 (RFC 8291 section 7).
    const shared = ecdh.computeSecret(receiverPublic);
    const ikm = hkdf(authSecret, shared, Buffer.concat([Buffer.from("WebPush: info\0", "latin1"), receiverPublic, senderPublic]), 32);
    const salt = fixed?.salt ?? (0, node_crypto_1.randomBytes)(16);
    const cek = hkdf(salt, ikm, Buffer.from("Content-Encoding: aes128gcm\0", "latin1"), 16);
    const nonce = hkdf(salt, ikm, Buffer.from("Content-Encoding: nonce\0", "latin1"), 12);
    const cipher = (0, node_crypto_1.createCipheriv)("aes-128-gcm", cek, nonce);
    // The 0x02 after the text marks the last (here: only) record.
    const record = Buffer.concat([cipher.update(Buffer.concat([plaintext, Buffer.from([2])])), cipher.final(), cipher.getAuthTag()]);
    const header = Buffer.alloc(21);
    salt.copy(header, 0);
    header.writeUInt32BE(RECORD_SIZE, 16);
    header.writeUInt8(senderPublic.length, 20);
    return Buffer.concat([header, senderPublic, record]);
}
const signingKeys = new Map();
function signingKey(keys) {
    let key = signingKeys.get(keys.privateKey);
    if (!key) {
        const pub = unb64u(keys.publicKey);
        key = (0, node_crypto_1.createPrivateKey)({ key: { kty: "EC", crv: "P-256", d: keys.privateKey, x: b64u(pub.subarray(1, 33)), y: b64u(pub.subarray(33, 65)) }, format: "jwk" });
        signingKeys.set(keys.privateKey, key);
    }
    return key;
}
/**
 * The Authorization header for one push service: a token signed with the server's key, for that
 * service's origin only, valid for an hour. `subject` tells push services how to reach us: our
 * website's address (never a person's email).
 */
function vapidAuthorization(endpoint, keys, subject, nowMs) {
    const part = (o) => b64u(Buffer.from(JSON.stringify(o)));
    const unsigned = `${part({ typ: "JWT", alg: "ES256" })}.${part({ aud: new URL(endpoint).origin, exp: Math.floor(nowMs / 1000) + 3600, sub: subject })}`;
    const signature = (0, node_crypto_1.sign)("sha256", Buffer.from(unsigned), { key: signingKey(keys), dsaEncoding: "ieee-p1363" });
    return `vapid t=${unsigned}.${b64u(signature)}, k=${keys.publicKey}`;
}
/** A new key pair for WEB_PUSH_PUBLIC_KEY and WEB_PUSH_PRIVATE_KEY. */
function newVapidKeys() {
    const { privateKey } = (0, node_crypto_1.generateKeyPairSync)("ec", { namedCurve: "prime256v1" });
    const jwk = privateKey.export({ format: "jwk" });
    return { publicKey: b64u(Buffer.concat([Buffer.from([4]), unb64u(jwk.x), unb64u(jwk.y)])), privateKey: jwk.d };
}
/** Whether the private key really belongs to the public one (checked when the server starts). */
function vapidKeysMatch(keys) {
    try {
        const ecdh = (0, node_crypto_1.createECDH)("prime256v1");
        ecdh.setPrivateKey(unb64u(keys.privateKey));
        return unb64u(keys.privateKey).length === 32 && ecdh.getPublicKey().equals(unb64u(keys.publicKey));
    }
    catch {
        return false;
    }
}
/**
 * The browser push services we send to. A browser's push address comes from the browser (that is,
 * from the client), so the server only ever calls these hosts: anything else could make it reach
 * an internal address (SSRF).
 */
const PUSH_SERVICES = [/^fcm\.googleapis\.com$/, /^updates\.push\.services\.mozilla\.com$/, /^web\.push\.apple\.com$/, /^[a-z0-9-]+\.notify\.windows\.com$/];
function isPushService(endpoint) {
    if (!URL.canParse(endpoint))
        return false;
    const u = new URL(endpoint);
    return u.protocol === "https:" && !u.port && !u.username && !u.password && PUSH_SERVICES.some((host) => host.test(u.hostname));
}
//# sourceMappingURL=web-push.js.map