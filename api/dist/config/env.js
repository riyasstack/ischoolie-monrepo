"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isPlaceholder = exports.EnvError = void 0;
exports.loadEnv = loadEnv;
/**
 * Settings, read once at startup and checked before anything else runs. The server refuses to
 * start when a setting is missing, malformed or still a placeholder, and in production when it
 * would weaken security (plain-HTTP origins, the database owner role, a Valkey without a password).
 * Error messages name the setting and the problem, never its value.
 */
const node_path_1 = require("node:path");
const zod_1 = require("zod");
const encrypted_storage_1 = require("../files/encrypted-storage");
const expo_copies_1 = require("./expo-copies");
const web_push_1 = require("../push/web-push");
class EnvError extends Error {
    problems;
    constructor(problems) {
        super(`Invalid settings:\n${problems.map((p) => `  - ${p}`).join("\n")}`);
        this.problems = problems;
        this.name = "EnvError";
    }
}
exports.EnvError = EnvError;
/** Text that someone left from an example file instead of a real value. */
const PLACEHOLDER = /change[-_ ]?me|replace[-_ ]?(me|with|this)|placeholder|your[-_ ]|<[^>]*>|\bx{3,}\b|\bexample\.(com|org|net)\b|^(todo|tbd|secret|password|test|dummy|null|undefined)$/i;
/** Passwords too weak to be anything but a default. */
const WEAK_PASSWORDS = new Set(["", "postgres", "password", "secret", "admin", "root", "ischoolie", "valkey", "redis", "changeme"]);
const isPlaceholder = (value) => PLACEHOLDER.test(value.trim());
exports.isPlaceholder = isPlaceholder;
const ROLE = /^[a-z_][a-z0-9_]{0,62}$/;
/** An optional setting where an empty value (a compose file's ${X:-}) means "not set". */
const optional = (t) => zod_1.z.preprocess((v) => (v === "" ? undefined : v), t.optional());
const schema = zod_1.z.object({
    NODE_ENV: zod_1.z.enum(["development", "test", "production"]),
    /** A real server, or an online test server (staging) that signs in with WorkOS's test environment. */
    DEPLOYMENT_STAGE: zod_1.z.enum(["production", "staging"]).default("production"),
    HOST: zod_1.z.string().min(1).default("127.0.0.1"),
    PORT: zod_1.z.coerce.number().int().min(1).max(65535).default(3000),
    DATABASE_URL: zod_1.z.string().min(1),
    DATABASE_OWNER_ROLE: zod_1.z.string().regex(ROLE, "must be a PostgreSQL role name"),
    VALKEY_URL: zod_1.z.string().min(1),
    CORS_ORIGINS: zod_1.z.string().min(1),
    WORKOS_CLIENT_ID: zod_1.z.string().min(1),
    WORKOS_API_KEY: zod_1.z.string().min(1),
    WORKOS_REDIRECT_URI: zod_1.z.string().min(1),
    WEB_APP_URL: zod_1.z.string().min(1),
    APP_REDIRECT_URIS: zod_1.z.string().min(1),
    TRUST_CLOUDFLARE: zod_1.z.enum(["true", "false"]).default("false"),
    CLIENT_IP_HEADER: zod_1.z
        .string()
        .regex(/^[a-z][a-z0-9-]{0,62}$/, "must be a header name in lower case, such as x-client-ip")
        .refine((h) => !["x-forwarded-for", "forwarded", "x-real-ip", "cf-connecting-ip", "host"].includes(h), "must be a header only your own proxy sets, such as x-client-ip")
        .optional(),
    SEED_MEDIA_DIR: zod_1.z.string().min(1).default((0, node_path_1.join)(__dirname, "..", "..", "assets", "seed")),
    FILE_ENCRYPTION_KEY: zod_1.z.string().min(1),
    STORAGE_DRIVER: zod_1.z.enum(["db", "s3"]).default("db"),
    S3_BUCKET: zod_1.z.string().optional(),
    S3_REGION: zod_1.z.string().optional(),
    S3_ENDPOINT: zod_1.z.string().optional(),
    S3_ACCESS_KEY_ID: zod_1.z.string().optional(),
    S3_SECRET_ACCESS_KEY: zod_1.z.string().optional(),
    S3_FORCE_PATH_STYLE: zod_1.z.enum(["true", "false"]).default("false"),
    S3_PREFIX: zod_1.z.string().regex(/^([A-Za-z0-9_-]+\/)*$/, "must be empty or end with / (letters, digits, _ and -)").optional(),
    /** Browser push: a key pair from "pnpm --filter @ischoolie/api push:keys". Both or neither. */
    WEB_PUSH_PUBLIC_KEY: optional(zod_1.z.string().regex(/^B[A-Za-z0-9_-]{86}$/, "must be a P-256 public key in base64url (87 characters, from push:keys)")),
    WEB_PUSH_PRIVATE_KEY: optional(zod_1.z.string().regex(/^[A-Za-z0-9_-]{43}$/, "must be a P-256 private key in base64url (43 characters, from push:keys)")),
    /** How push services can reach us (https:// or mailto:). Defaults to WEB_APP_URL. */
    WEB_PUSH_SUBJECT: optional(zod_1.z.string().regex(/^(https:\/\/|mailto:)\S+$/, "must start with https:// or mailto:")),
    /** Only when Expo's "enhanced security for push notifications" is on for the project. */
    EXPO_ACCESS_TOKEN: optional(zod_1.z.string().min(20)),
});
/** The app's own scheme (iSchoolie's store builds) for app sign-in hand-offs. */
const APP_SCHEME = /^ischoolie:\/\/[a-z0-9/_-]+$/;
/** A serialized origin (scheme://host[:port]) or null when the text isn't one. */
function toOrigin(text) {
    if (!URL.canParse(text))
        return null;
    const u = new URL(text);
    if (u.protocol !== "http:" && u.protocol !== "https:")
        return null;
    if (u.username || u.password || u.search || u.hash || (u.pathname !== "/" && u.pathname !== ""))
        return null;
    // Exact host names only: no wildcards or other characters URL parsing lets through.
    if (!/^(?:[a-z0-9-]+\.)*[a-z0-9-]+$|^\[[0-9a-f:.]+\]$/.test(u.hostname))
        return null;
    if (text.replace(/\/$/, "") !== u.origin)
        return null;
    return u.origin;
}
const isLocalHost = (hostname) => hostname === "localhost" || hostname === "127.0.0.1" || hostname === "[::1]" || hostname.endsWith(".localhost");
function checkUrl(name, value, protocols, problems) {
    if (!URL.canParse(value)) {
        problems.push(`${name}: not a valid URL`);
        return null;
    }
    const u = new URL(value);
    if (!protocols.includes(u.protocol)) {
        problems.push(`${name}: must start with ${protocols.map((p) => `${p}//`).join(" or ")}`);
        return null;
    }
    const password = decodeURIComponent(u.password);
    if ((0, exports.isPlaceholder)(password) || WEAK_PASSWORDS.has(password.toLowerCase())) {
        problems.push(`${name}: the password is missing, a placeholder or a default (run "pnpm setup" for a random one)`);
    }
    return u;
}
/**
 * Reads and checks the settings. Throws EnvError listing the problems: first every missing or
 * malformed setting at once, then (when those are fine) every deeper problem at once.
 */
function loadEnv(source = process.env) {
    const problems = [];
    const parsed = schema.safeParse(source);
    if (!parsed.success) {
        for (const issue of parsed.error.issues) {
            const name = String(issue.path[0] ?? "settings");
            problems.push(source[name] === undefined || source[name] === "" ? `${name}: missing` : `${name}: ${issue.message}`);
        }
        throw new EnvError(problems);
    }
    const s = parsed.data;
    const production = s.NODE_ENV === "production";
    // Demo mode (fictional workspaces without sign-in) was removed: everyone signs in.
    const mode = source.APP_MODE?.trim();
    if (mode && mode !== "live")
        problems.push("APP_MODE: demo mode was removed; leave APP_MODE out");
    for (const name of Object.keys(schema.shape)) {
        const value = source[name];
        if (value !== undefined && (0, exports.isPlaceholder)(value))
            problems.push(`${name}: still a placeholder`);
    }
    const db = checkUrl("DATABASE_URL", s.DATABASE_URL, ["postgres:", "postgresql:"], problems);
    if (db) {
        const user = decodeURIComponent(db.username);
        if (!user)
            problems.push("DATABASE_URL: no user name");
        // The API must never run as the role that owns the tables (it would bypass row-level security).
        else if (production && (user === s.DATABASE_OWNER_ROLE || user === "postgres")) {
            problems.push("DATABASE_URL: uses the database owner or superuser role; production must use the restricted app role");
        }
        if (db.pathname.length <= 1)
            problems.push("DATABASE_URL: no database name");
    }
    // ---- files
    let encryptionKey = Buffer.alloc(0);
    try {
        encryptionKey = (0, encrypted_storage_1.parseFileKey)(s.FILE_ENCRYPTION_KEY);
    }
    catch {
        problems.push('FILE_ENCRYPTION_KEY: must be 32 random bytes in base64 (run "pnpm setup" for one)');
    }
    let s3 = null;
    if (s.STORAGE_DRIVER === "s3") {
        const need = ["S3_BUCKET", "S3_REGION", "S3_ACCESS_KEY_ID", "S3_SECRET_ACCESS_KEY"];
        for (const name of need)
            if (!s[name])
                problems.push(`${name}: missing (STORAGE_DRIVER=s3)`);
        if (s.S3_ENDPOINT) {
            const u = URL.canParse(s.S3_ENDPOINT) ? new URL(s.S3_ENDPOINT) : null;
            if (!u)
                problems.push("S3_ENDPOINT: not a valid URL");
            else if (u.protocol !== "https:" && !(u.protocol === "http:" && !production && isLocalHost(u.hostname)))
                problems.push("S3_ENDPOINT: must use https");
            else if (u.username || u.password)
                problems.push("S3_ENDPOINT: no credentials in the address (use S3_ACCESS_KEY_ID and S3_SECRET_ACCESS_KEY)");
        }
        if (need.every((name) => s[name])) {
            s3 = {
                bucket: s.S3_BUCKET,
                region: s.S3_REGION,
                endpoint: s.S3_ENDPOINT || undefined,
                forcePathStyle: s.S3_FORCE_PATH_STYLE === "true",
                accessKeyId: s.S3_ACCESS_KEY_ID,
                secretAccessKey: s.S3_SECRET_ACCESS_KEY,
                prefix: s.S3_PREFIX ?? "",
            };
        }
    }
    const valkey = checkUrl("VALKEY_URL", s.VALKEY_URL, ["redis:", "rediss:"], problems);
    if (valkey && !valkey.password)
        problems.push("VALKEY_URL: no password");
    const origins = [];
    for (const raw of s.CORS_ORIGINS.split(",").map((o) => o.trim()).filter(Boolean)) {
        const origin = toOrigin(raw);
        if (!origin) {
            problems.push(`CORS_ORIGINS: "${raw.slice(0, 80)}" is not an origin like https://app.example.org (no path, no wildcard)`);
            continue;
        }
        const u = new URL(origin);
        if (production && u.protocol !== "https:")
            problems.push(`CORS_ORIGINS: ${origin} must use https in production`);
        if (production && isLocalHost(u.hostname))
            problems.push(`CORS_ORIGINS: ${origin} is a local address, not allowed in production`);
        origins.push(origin);
    }
    if (!origins.length && !problems.some((p) => p.startsWith("CORS_ORIGINS")))
        problems.push("CORS_ORIGINS: no origins listed");
    // ---- sign-in
    const httpsOrLocal = (name, value) => {
        if (!URL.canParse(value)) {
            problems.push(`${name}: not a valid URL`);
            return null;
        }
        const u = new URL(value);
        if (u.protocol !== "https:" && !(u.protocol === "http:" && !production && isLocalHost(u.hostname))) {
            problems.push(`${name}: must use https${production ? "" : " (or http on localhost while developing)"}`);
            return null;
        }
        if (u.username || u.password || u.hash)
            problems.push(`${name}: no credentials or #fragment allowed`);
        return u;
    };
    const callback = httpsOrLocal("WORKOS_REDIRECT_URI", s.WORKOS_REDIRECT_URI);
    if (callback && !callback.pathname.endsWith("/v1/auth/callback"))
        problems.push("WORKOS_REDIRECT_URI: must be this API's /v1/auth/callback address");
    const webApp = httpsOrLocal("WEB_APP_URL", s.WEB_APP_URL);
    const corsBroken = problems.some((p) => p.startsWith("CORS_ORIGINS"));
    if (webApp && !corsBroken && !origins.includes(webApp.origin))
        problems.push("WEB_APP_URL: its origin must be listed in CORS_ORIGINS");
    const appRedirects = [];
    for (const raw of s.APP_REDIRECT_URIS.split(",").map((x) => x.trim()).filter(Boolean)) {
        if (APP_SCHEME.test(raw))
            appRedirects.push(raw);
        else if (httpsOrLocal("APP_REDIRECT_URIS", raw))
            appRedirects.push(new URL(raw).toString());
    }
    if (!appRedirects.length && !problems.some((p) => p.startsWith("APP_REDIRECT_URIS")))
        problems.push("APP_REDIRECT_URIS: none listed");
    const staging = s.DEPLOYMENT_STAGE === "staging";
    if (production && !staging && s.WORKOS_API_KEY.startsWith("sk_test_"))
        problems.push("WORKOS_API_KEY: a WorkOS staging key; production needs the production environment's key");
    // And the other way round: a test server never holds the real sign-in key.
    if (staging && !s.WORKOS_API_KEY.startsWith("sk_test_"))
        problems.push("WORKOS_API_KEY: a staging server must use the WorkOS staging key (sk_test_…)");
    const vapid = s.WEB_PUSH_PUBLIC_KEY && s.WEB_PUSH_PRIVATE_KEY ? { publicKey: s.WEB_PUSH_PUBLIC_KEY, privateKey: s.WEB_PUSH_PRIVATE_KEY } : null;
    if (!s.WEB_PUSH_PUBLIC_KEY !== !s.WEB_PUSH_PRIVATE_KEY)
        problems.push("WEB_PUSH_PUBLIC_KEY and WEB_PUSH_PRIVATE_KEY: set both or neither");
    else if (vapid && !(0, web_push_1.vapidKeysMatch)(vapid))
        problems.push("WEB_PUSH_PRIVATE_KEY: doesn't belong to WEB_PUSH_PUBLIC_KEY (make a new pair with push:keys)");
    // Push services want a way to reach the sender: an https page or a mailto: address.
    const pushSubject = s.WEB_PUSH_SUBJECT ?? (webApp?.protocol === "https:" ? webApp.origin : "");
    if (vapid && !pushSubject)
        problems.push("WEB_PUSH_SUBJECT: needed while WEB_APP_URL isn't https (an https:// page or a mailto: address)");
    if (problems.length)
        throw new EnvError(problems);
    return {
        nodeEnv: s.NODE_ENV,
        host: s.HOST,
        port: s.PORT,
        databaseUrl: s.DATABASE_URL,
        databaseOwnerRole: s.DATABASE_OWNER_ROLE,
        valkeyUrl: s.VALKEY_URL,
        corsOrigins: [...new Set(origins)],
        corsCopies: (0, expo_copies_1.expoCopiesOf)(s.WEB_APP_URL),
        seedMediaDir: s.SEED_MEDIA_DIR,
        files: { encryptionKey, driver: s.STORAGE_DRIVER, s3 },
        push: { webPush: vapid ? { keys: vapid, subject: pushSubject } : null, expoAccessToken: s.EXPO_ACCESS_TOKEN ?? null },
        auth: {
            workosClientId: s.WORKOS_CLIENT_ID,
            workosApiKey: s.WORKOS_API_KEY,
            workosRedirectUri: s.WORKOS_REDIRECT_URI,
            webAppUrl: s.WEB_APP_URL.replace(/\/+$/, ""),
            appRedirectUris: [...new Set(appRedirects)],
            trustCloudflare: s.TRUST_CLOUDFLARE === "true",
            clientIpHeader: s.CLIENT_IP_HEADER ?? null,
        },
    };
}
//# sourceMappingURL=env.js.map