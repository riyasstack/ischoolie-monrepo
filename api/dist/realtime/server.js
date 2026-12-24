"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.VALKEY_CHANNEL = exports.REALTIME_PATH = void 0;
exports.attachRealtime = attachRealtime;
const common_1 = require("@nestjs/common");
const socket_io_1 = require("socket.io");
const zod_1 = require("zod");
const api_error_1 = require("../common/api-error");
const cookies_1 = require("../auth/cookies");
const client_ip_1 = require("../auth/client-ip");
const realtime_1 = require("../social/realtime");
exports.REALTIME_PATH = "/v1/realtime";
exports.VALKEY_CHANNEL = "isc:realtime:v1";
const RECHECK_MS = 5 * 60_000;
const CONNECTS_PER_MINUTE = 30;
const room = (ws, userId) => `${ws}:${userId}`;
/** True when the Origin names this server itself (scheme http/https, same host and port). */
function sameServer(origin, host) {
    if (!host)
        return false;
    try {
        const u = new URL(origin);
        return (u.protocol === "http:" || u.protocol === "https:") && u.host === host.toLowerCase() && origin === u.origin;
    }
    catch {
        return false;
    }
}
const wireEvent = zod_1.z.union([
    zod_1.z.object({ type: zod_1.z.literal("notification"), ws: zod_1.z.string().min(1), users: zod_1.z.array(zod_1.z.string().min(1)).max(10_000) }),
    zod_1.z.object({ type: zod_1.z.enum(["message", "conversation", "read"]), ws: zod_1.z.string().min(1), users: zod_1.z.array(zod_1.z.string().min(1)).max(10_000), conversationId: zod_1.z.string().min(1) }),
    zod_1.z.object({ type: zod_1.z.literal("typing"), ws: zod_1.z.string().min(1), users: zod_1.z.array(zod_1.z.string().min(1)).max(10_000), conversationId: zod_1.z.string().min(1), from: zod_1.z.string().min(1) }),
]);
/** The handshake as a request the sign-in checks understand: only the token, never cookies. */
function asRequest(req, token) {
    const headers = { ...req.headers, cookie: undefined, authorization: token ? `Bearer ${token}` : undefined };
    return { headers, socket: req.socket };
}
function refusal(e) {
    const code = e instanceof api_error_1.ApiError ? e.code : "INTERNAL";
    const err = new Error(e instanceof api_error_1.ApiError ? e.message : "Can’t connect right now.");
    err.data = { code };
    return err;
}
async function attachRealtime(http, opts) {
    const log = new common_1.Logger("realtime");
    const allowed = new Set(opts.corsOrigins);
    const io = new socket_io_1.Server(http, {
        path: exports.REALTIME_PATH,
        // WebSocket only: no long-polling fallback, so several servers need no sticky sessions.
        transports: ["websocket"],
        serveClient: false,
        // Apps never send anything but the handshake.
        maxHttpBufferSize: 2_048,
        connectTimeout: 10_000,
        // A browser must be one of ours. Phone apps send no Origin (iPhone), or the server's own
        // address (React Native on Android does that), which no other website can claim.
        allowRequest: (req, done) => {
            const origin = req.headers.origin;
            const ok = origin === undefined || allowed.has(origin) || sameServer(origin, req.headers.host);
            if (!ok)
                log.debug(`refused a connection from origin ${origin}`);
            done(null, ok);
        },
    });
    // Development help: why a connection was turned away before the sign-in check.
    io.engine.on("connection_error", (e) => log.debug(`connection refused early: ${e.message} (${e.code})`));
    io.use((socket, next) => {
        const raw = socket.handshake.auth?.token;
        const token = typeof raw === "string" ? raw : null;
        const req = asRequest(socket.request, token);
        // The token must look like one (bearerToken checks the shape) before anything is looked up.
        void (async () => {
            await opts.limit(`realtime:${(0, client_ip_1.clientIp)(req, opts.trustCloudflare, opts.clientIpHeader ?? null)}`, CONNECTS_PER_MINUTE, 60);
            if (!(0, cookies_1.bearerToken)(req))
                throw new api_error_1.ApiError("SESSION_REQUIRED", "Sign in to get live updates.");
            const who = await opts.authenticate(req);
            socket.data = { token, ws: who.ws, userId: who.userId };
            await socket.join(room(who.ws, who.userId));
        })().then(() => next(), (e) => {
            const err = refusal(e);
            log.debug(`refused a connection: ${err.data.code}`);
            next(err);
        });
    });
    io.on("connection", (socket) => {
        // One way only: anything an app sends ends the connection.
        socket.onAny(() => socket.disconnect(true));
        log.debug(`connection opened (${io.engine.clientsCount} on this server)`);
        socket.on("disconnect", () => log.debug(`connection closed (${io.engine.clientsCount} on this server)`));
    });
    // Every few minutes: is each connection's token still good, for the same person?
    let checking = false;
    const recheck = setInterval(() => {
        if (checking)
            return;
        checking = true;
        void (async () => {
            for (const socket of io.of("/").sockets.values()) {
                const d = socket.data;
                try {
                    const who = await opts.authenticate(asRequest(socket.request, d.token));
                    if (who.ws !== d.ws || who.userId !== d.userId)
                        socket.disconnect(true);
                }
                catch (e) {
                    // Only a refused token closes the connection; a database hiccup doesn't.
                    if (e instanceof api_error_1.ApiError)
                        socket.disconnect(true);
                }
            }
        })().finally(() => (checking = false));
    }, opts.recheckMs ?? RECHECK_MS);
    recheck.unref();
    const deliver = (e) => {
        io.to(e.users.map((u) => room(e.ws, u))).emit(e.type, (0, realtime_1.wirePayload)(e));
    };
    let pub;
    let sub;
    if (opts.valkey) {
        pub = opts.valkey.duplicate({ connectionName: "ischoolie-realtime-pub" });
        sub = opts.valkey.duplicate({ connectionName: "ischoolie-realtime-sub" });
        await Promise.all([pub.connect(), sub.connect()]);
        await sub.subscribe(exports.VALKEY_CHANNEL);
        sub.on("message", (channel, raw) => {
            if (channel !== exports.VALKEY_CHANNEL)
                return;
            let parsed;
            try {
                parsed = JSON.parse(raw);
            }
            catch {
                return;
            }
            const e = wireEvent.safeParse(parsed);
            if (e.success && realtime_1.REALTIME_TYPES.includes(e.data.type))
                deliver(e.data);
        });
    }
    const publisher = pub;
    (0, realtime_1.setRealtimeSink)((e) => {
        if (!publisher)
            return deliver(e);
        publisher.publish(exports.VALKEY_CHANNEL, JSON.stringify(e)).catch((err) => {
            log.warn(`Valkey publish failed, delivering on this server only: ${err instanceof Error ? err.message : String(err)}`);
            deliver(e);
        });
    });
    let closed = false;
    return {
        io,
        close: async () => {
            if (closed)
                return;
            closed = true;
            (0, realtime_1.setRealtimeSink)(null);
            clearInterval(recheck);
            // io.close() would also close the HTTP server; Nest does that itself, so only end the sockets.
            io.disconnectSockets(true);
            io.engine.close();
            await Promise.allSettled([pub?.quit(), sub?.quit()]);
        },
    };
}
//# sourceMappingURL=server.js.map