export interface VapidKeys {
    /** The uncompressed P-256 public key (65 bytes), base64url: what browsers subscribe with. */
    publicKey: string;
    /** The private key (32 bytes), base64url. A secret: server settings only. */
    privateKey: string;
}
/**
 * Encrypts a push message for the browser holding these keys. The body is the RFC 8188 header
 * (salt, record size, the sender's one-time public key) and one encrypted record. `fixed` is for
 * the RFC's test vector only: normally the salt and the one-time key are new for every message.
 */
export declare function encryptForBrowser(plaintext: Buffer, keys: {
    p256dh: string;
    auth: string;
}, fixed?: {
    salt: Buffer;
    senderPrivateKey: Buffer;
}): Buffer;
/**
 * The Authorization header for one push service: a token signed with the server's key, for that
 * service's origin only, valid for an hour. `subject` tells push services how to reach us: our
 * website's address (never a person's email).
 */
export declare function vapidAuthorization(endpoint: string, keys: VapidKeys, subject: string, nowMs: number): string;
/** A new key pair for WEB_PUSH_PUBLIC_KEY and WEB_PUSH_PRIVATE_KEY. */
export declare function newVapidKeys(): VapidKeys;
/** Whether the private key really belongs to the public one (checked when the server starts). */
export declare function vapidKeysMatch(keys: VapidKeys): boolean;
export declare function isPushService(endpoint: string): boolean;
