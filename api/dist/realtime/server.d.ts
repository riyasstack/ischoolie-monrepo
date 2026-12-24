/**
 * Live updates over Socket.IO, replacing the old site's Ably (Phase 6). The connection only goes
 * one way, server to app: "something changed, re-read it". Events carry ids only (social/realtime.ts).
 *
 * Who may connect (checked before anything is joined):
 * - the app sends its session token in the handshake (`auth: { token }`), the same token it sends
 *   as "Authorization: Bearer" on every request. Cookies are never used, so another website can't
 *   open a connection with someone's browser session.
 * - full members only (people still signing up have nothing to hear).
 * - browsers must come from an address in CORS_ORIGINS; phone apps send no Origin, or (Android)
 *   the API's own address.
 * - at most 30 connections a minute per network address.
 * Each connection joins exactly one room, its own person's. Every 5 minutes each connection's
 * token is checked again: once it has signed out, expired or switched person, it's closed.
 *
 * Several API servers: each event goes through Valkey (one pub/sub channel), and every server
 * passes it to its own connections. If Valkey is down, the event still reaches this server's
 * connections, and apps on other servers catch up by polling as before.
 */
import type { Server as HttpServer } from "node:http";
import type { Request } from "express";
import type { Redis } from "ioredis";
import { Server } from "socket.io";
export declare const REALTIME_PATH = "/v1/realtime";
export declare const VALKEY_CHANNEL = "isc:realtime:v1";
/** Who a token belongs to. Throws (ApiError) when it may not connect. */
export type Authenticate = (req: Request) => Promise<{
    ws: string;
    userId: string;
}>;
export interface RealtimeOptions {
    corsOrigins: string[];
    trustCloudflare: boolean;
    /** See auth/client-ip.ts. */
    clientIpHeader?: string | null;
    authenticate: Authenticate;
    /** Counts a connection attempt; throws RATE_LIMITED past the limit. */
    limit: (key: string, limit: number, windowSeconds: number) => Promise<void>;
    /** Valkey, to reach the connections on other API servers. Left out: this server only. */
    valkey?: Redis;
    recheckMs?: number;
}
export interface Realtime {
    io: Server;
    close: () => Promise<void>;
}
export declare function attachRealtime(http: HttpServer, opts: RealtimeOptions): Promise<Realtime>;
