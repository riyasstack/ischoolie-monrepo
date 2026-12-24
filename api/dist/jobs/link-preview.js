"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PreviewError = void 0;
exports.isPublicAddress = isPublicAddress;
exports.safeFetch = safeFetch;
exports.parseMetadata = parseMetadata;
exports.fetchAndStorePreview = fetchAndStorePreview;
/**
 * Link preview cards: the worker side. Ported from web/src/server/services/link-preview.ts.
 *
 * Fetching happens only in the worker (never during a user request) with SSRF guards:
 *  - http/https only, default ports only (80/443), no credentials in URLs
 *  - every DNS answer must be a public unicast address (no loopback, private, link-local,
 *    CGNAT, multicast, reserved, or IPv4-mapped private ranges)
 *  - the socket connects to the vetted address (no second lookup, so no DNS rebinding)
 *  - each redirect is re-validated (max 3); 5 s timeout per request
 *  - HTML only, at most 512 KB read; images at most 3 MB, re-encoded with sharp
 * Previews are cached per workspace and URL. The request side is requestPreview (social/posts.ts).
 */
const node_http_1 = __importDefault(require("node:http"));
const node_https_1 = __importDefault(require("node:https"));
const promises_1 = __importDefault(require("node:dns/promises"));
const drizzle_orm_1 = require("drizzle-orm");
const ipaddr_js_1 = __importDefault(require("ipaddr.js"));
const sharp_1 = __importDefault(require("sharp"));
const common_1 = require("@nestjs/common");
const t = __importStar(require("../db/schema"));
const tx_1 = require("../db/tx");
const HTML_LIMIT = 512 * 1024;
const IMAGE_LIMIT = 3 * 1024 * 1024;
const TIMEOUT_MS = 5000;
const MAX_REDIRECTS = 3;
const UA = "iSchoolieLinkPreview/1.0 (link previews)";
class PreviewError extends Error {
}
exports.PreviewError = PreviewError;
/** Public unicast only. Exported for tests. */
function isPublicAddress(address) {
    if (!ipaddr_js_1.default.isValid(address))
        return false;
    let addr = ipaddr_js_1.default.parse(address);
    if (addr.kind() === "ipv6" && addr.isIPv4MappedAddress())
        addr = addr.toIPv4Address();
    return addr.range() === "unicast";
}
async function vet(u, opts) {
    if (u.protocol !== "http:" && u.protocol !== "https:")
        throw new PreviewError("unsupported protocol");
    if (u.username || u.password)
        throw new PreviewError("credentials in URL");
    if (u.port && !((u.protocol === "http:" && u.port === "80") || (u.protocol === "https:" && u.port === "443")) && !opts.allowAddress)
        throw new PreviewError("non-default port");
    const host = u.hostname.replace(/^\[|\]$/g, "");
    const allow = opts.allowAddress ?? isPublicAddress;
    const addresses = ipaddr_js_1.default.isValid(host) ? [host] : await (opts.resolve ?? (async (h) => (await promises_1.default.lookup(h, { all: true, verbatim: true })).map((a) => a.address)))(host);
    if (!addresses.length)
        throw new PreviewError("no address");
    for (const a of addresses)
        if (!allow(a))
            throw new PreviewError("blocked address");
    return addresses[0];
}
function requestOnce(u, address, accept, limit) {
    return new Promise((resolve, reject) => {
        const lib = u.protocol === "https:" ? node_https_1.default : node_http_1.default;
        // Pin the connection to the vetted address while keeping SNI/Host as the hostname.
        const lookup = (_host, options, cb) => {
            const family = address.includes(":") ? 6 : 4;
            if (options.all)
                cb(null, [{ address, family }]);
            else
                cb(null, address, family);
        };
        const req = lib.request(u, { method: "GET", lookup, headers: { "user-agent": UA, accept, "accept-language": "en" }, timeout: TIMEOUT_MS }, (res) => {
            const status = res.statusCode ?? 0;
            if (status >= 300 && status < 400 && res.headers.location) {
                res.resume();
                return resolve({ status, url: u, type: "", body: Buffer.alloc(0), location: res.headers.location });
            }
            const type = String(res.headers["content-type"] ?? "").toLowerCase();
            const declared = Number(res.headers["content-length"] ?? 0);
            if (declared > limit) {
                res.destroy();
                return reject(new PreviewError("response too large"));
            }
            const chunks = [];
            let size = 0;
            res.on("data", (c) => {
                size += c.length;
                if (size > limit) {
                    // HTML: keep what we have (metadata lives in <head>); images: reject.
                    if (accept.startsWith("text/html")) {
                        res.destroy();
                        resolve({ status, url: u, type, body: Buffer.concat(chunks) });
                    }
                    else {
                        res.destroy();
                        reject(new PreviewError("response too large"));
                    }
                    return;
                }
                chunks.push(c);
            });
            res.on("end", () => resolve({ status, url: u, type, body: Buffer.concat(chunks) }));
            res.on("error", reject);
        });
        req.on("timeout", () => req.destroy(new PreviewError("timeout")));
        req.on("error", reject);
        req.end();
    });
}
async function safeFetch(raw, accept, limit, opts = {}) {
    let u = new URL(raw);
    for (let i = 0; i <= MAX_REDIRECTS; i++) {
        const address = await vet(u, opts);
        const r = await requestOnce(u, address, accept, limit);
        if (r.location) {
            u = new URL(r.location, u);
            continue;
        }
        return r;
    }
    throw new PreviewError("too many redirects");
}
function decodeEntities(s) {
    return s
        .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Math.min(Number(n), 0x10ffff)))
        .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(Math.min(parseInt(n, 16), 0x10ffff)))
        .replace(/&quot;/g, '"')
        .replace(/&#39;|&apos;/g, "'")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&nbsp;/g, " ")
        .replace(/&amp;/g, "&");
}
function clean(s, max) {
    if (!s)
        return null;
    const t = decodeEntities(s).replace(/<[^>]*>/g, "").replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim();
    if (!t)
        return null;
    return Array.from(t).length > max ? `${Array.from(t).slice(0, max - 1).join("")}…` : t;
}
/** Extracts Open Graph / Twitter card / fallback metadata from HTML. Exported for tests. */
function parseMetadata(html, base) {
    const head = html.slice(0, HTML_LIMIT);
    const meta = {};
    for (const m of head.matchAll(/<meta\b[^>]*>/gi)) {
        const tag = m[0];
        const key = /(?:property|name)\s*=\s*["']([^"']+)["']/i.exec(tag)?.[1]?.toLowerCase();
        const content = /content\s*=\s*["']([^"']*)["']/i.exec(tag)?.[1];
        if (key && content !== undefined && !(key in meta))
            meta[key] = content;
    }
    const titleTag = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(head)?.[1];
    const imageRaw = meta["og:image:secure_url"] ?? meta["og:image"] ?? meta["twitter:image"];
    let image = null;
    if (imageRaw) {
        try {
            const iu = new URL(decodeEntities(imageRaw), base);
            if (iu.protocol === "https:" || iu.protocol === "http:")
                image = iu.toString();
        }
        catch {
            /* ignore bad image URL */
        }
    }
    return {
        title: clean(meta["og:title"] ?? meta["twitter:title"] ?? titleTag, 120),
        description: clean(meta["og:description"] ?? meta["twitter:description"] ?? meta["description"], 240),
        siteName: clean(meta["og:site_name"], 60) ?? base.hostname.replace(/^www\./, ""),
        image,
    };
}
const log = new common_1.Logger("link-preview");
/** Worker handler: fetch, parse, store. Failures are recorded on the card, not retried forever. */
async function fetchAndStorePreview(db, storage, job, opts = {}) {
    const { workspaceId, url, requestedBy } = job;
    const actor = { workspaceId, userId: requestedBy };
    const [row] = await (0, tx_1.withActor)(db, actor, (tx) => tx.select({ id: t.linkPreview.id, status: t.linkPreview.status }).from(t.linkPreview).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.linkPreview.workspaceId, workspaceId), (0, drizzle_orm_1.eq)(t.linkPreview.url, url))).limit(1));
    if (!row || row.status === "ok")
        return "skipped";
    try {
        const page = await safeFetch(url, "text/html,application/xhtml+xml;q=0.9,*/*;q=0.1", HTML_LIMIT, opts);
        if (page.status < 200 || page.status >= 300)
            throw new PreviewError(`http ${page.status}`);
        if (!/text\/html|application\/xhtml\+xml/.test(page.type))
            throw new PreviewError("not html");
        const md = parseMetadata(page.body.toString("utf8"), page.url);
        if (!md.title && !md.description)
            throw new PreviewError("no metadata");
        let imageMediaId = null;
        if (md.image) {
            try {
                const img = await safeFetch(md.image, "image/avif,image/webp,image/png,image/jpeg,image/gif;q=0.8", IMAGE_LIMIT, opts);
                if (img.status >= 200 && img.status < 300 && img.type.startsWith("image/")) {
                    const out = await (0, sharp_1.default)(img.body, { limitInputPixels: 40_000_000, failOn: "error" })
                        .rotate()
                        .resize({ width: 1200, height: 1200, fit: "inside", withoutEnlargement: true })
                        .jpeg({ quality: 82 })
                        .toBuffer({ resolveWithObject: true });
                    const id = crypto.randomUUID().replace(/-/g, "");
                    const key = `ws/${workspaceId}/cards/${id}.jpg`;
                    await storage.put(key, out.data);
                    // Owned by the author whose post triggered the fetch; served to the workspace like any card.
                    await (0, tx_1.withActor)(db, actor, (tx) => tx.insert(t.mediaAsset).values({ id, workspaceId, ownerId: requestedBy, kind: "IMAGE", scope: "CARD", mime: "image/jpeg", storageKey: key, width: out.info.width, height: out.info.height, bytes: out.data.length, alt: "" }));
                    imageMediaId = id;
                }
            }
            catch (e) {
                log.log(`card image skipped: ${e instanceof Error ? e.message : String(e)}`);
            }
        }
        await (0, tx_1.withActor)(db, actor, (tx) => tx
            .update(t.linkPreview)
            .set({ status: "ok", finalUrl: page.url.toString(), title: md.title, description: md.description, siteName: md.siteName, imageMediaId, fetchedAt: new Date(), error: null })
            .where((0, drizzle_orm_1.eq)(t.linkPreview.id, row.id)));
        return "ok";
    }
    catch (e) {
        const reason = e instanceof Error ? e.message : String(e);
        await (0, tx_1.withActor)(db, actor, (tx) => tx.update(t.linkPreview).set({ status: "failed", error: reason.slice(0, 200), fetchedAt: new Date() }).where((0, drizzle_orm_1.eq)(t.linkPreview.id, row.id)));
        log.log(`preview failed: ${reason.slice(0, 120)}`);
        return "failed";
    }
}
//# sourceMappingURL=link-preview.js.map