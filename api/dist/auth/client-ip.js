"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.clientIp = clientIp;
/**
 * The visitor's network address, for rate limits. Headers are easy to fake, so none is trusted
 * unless the server is known to sit behind a proxy that sets it:
 *  - Cloudflare (TRUST_CLOUDFLARE=true): Cloudflare's own CF-Connecting-IP;
 *  - our own reverse proxy (CLIENT_IP_HEADER, e.g. x-client-ip): the one header that proxy always
 *    overwrites with the address it sees (deploy/Caddyfile). Only safe when the API can't be
 *    reached except through that proxy, as in deploy/compose.yaml.
 * X-Forwarded-For is never used: clients can add their own entries to it.
 */
const node_net_1 = require("node:net");
function clientIp(req, trustCloudflare, header = null) {
    if (trustCloudflare) {
        const cf = req.headers["cf-connecting-ip"];
        if (typeof cf === "string" && (0, node_net_1.isIP)(cf.trim()))
            return cf.trim();
    }
    if (header) {
        const value = req.headers[header];
        if (typeof value === "string" && (0, node_net_1.isIP)(value.trim()))
            return value.trim();
    }
    return req.socket.remoteAddress ?? "unknown";
}
//# sourceMappingURL=client-ip.js.map