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
Object.defineProperty(exports, "__esModule", { value: true });
exports.listInstitutions = listInstitutions;
exports.publicInstitution = publicInstitution;
/** Public institution discovery: only verified institutions, only their public fields. Ported from web/src/server/institutions/directory.ts. */
const drizzle_orm_1 = require("drizzle-orm");
const t = __importStar(require("../db/schema"));
const api_error_1 = require("../common/api-error");
const graph_1 = require("../social/graph");
const messages_1 = require("../social/messages");
const classroom_1 = require("./classroom");
const PAGE = 24;
async function listInstitutions(s, f) {
    const like = (v) => `%${(0, messages_1.likeEscape)(v.trim())}%`;
    const offset = Math.max(0, Number.parseInt(f.cursor ?? "0", 10) || 0);
    const rows = await s.tx
        .select()
        .from(t.institution)
        .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.institution.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.eq)(t.institution.status, "VERIFIED"), f.q.trim() ? (0, drizzle_orm_1.sql) `${t.institution.nameLower} LIKE ${like(f.q.toLowerCase())}` : undefined, f.type ? (0, drizzle_orm_1.eq)(t.institution.type, f.type) : undefined, f.city.trim() ? (0, drizzle_orm_1.ilike)(t.institution.city, like(f.city)) : undefined, f.state.trim() ? (0, drizzle_orm_1.ilike)(t.institution.state, like(f.state)) : undefined, f.program.trim() ? (0, drizzle_orm_1.sql) `${f.program.trim()} = ANY(${t.institution.programsOffered})` : undefined))
        .orderBy((0, drizzle_orm_1.asc)(t.institution.nameLower), (0, drizzle_orm_1.asc)(t.institution.id))
        .offset(offset)
        .limit(PAGE + 1);
    return { items: rows.slice(0, PAGE).map(card), nextCursor: rows.length > PAGE ? String(offset + PAGE) : null };
}
const card = (i) => ({
    id: i.id,
    slug: i.slug,
    name: i.name,
    type: i.type,
    city: i.city,
    state: i.state,
    country: i.country,
    description: i.description,
    website: i.website || null,
    logoUrl: (0, graph_1.mediaUrl)(i.logoMediaId),
    verified: i.status === "VERIFIED",
});
async function publicInstitution(s, slug) {
    const i = await s.tx.query.institution.findFirst({
        where: (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.institution.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.eq)(t.institution.slug, slug)),
        with: { officialUser: { columns: { handle: true, suspended: true } } },
    });
    if (!i || i.status !== "VERIFIED")
        throw (0, api_error_1.notFound)("That institution");
    const me = s.ctx.member ? s.ctx.actor.id : null;
    const announcements = await (0, classroom_1.announcementsFor)(s, i.id, { classIds: [], audiences: ["PUBLIC"], take: 20 });
    const [membership] = me
        ? await s.tx
            .select({ status: t.institutionMembership.status, expiresAt: t.institutionMembership.expiresAt })
            .from(t.institutionMembership)
            .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.institutionMembership.institutionId, i.id), (0, drizzle_orm_1.eq)(t.institutionMembership.userId, me)))
            .limit(1)
        : [];
    const [student] = me
        ? await s.tx.select({ id: t.studentRecord.id }).from(t.studentRecord).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.studentRecord.institutionId, i.id), (0, drizzle_orm_1.eq)(t.studentRecord.userId, me))).limit(1)
        : [];
    const [claim] = me
        ? await s.tx
            .select({ status: t.enrollmentClaim.status })
            .from(t.enrollmentClaim)
            .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.enrollmentClaim.institutionId, i.id), (0, drizzle_orm_1.eq)(t.enrollmentClaim.userId, me), (0, drizzle_orm_1.inArray)(t.enrollmentClaim.status, ["PENDING", "NEEDS_INFO"])))
            .limit(1)
        : [];
    return {
        ...card(i),
        coverUrl: (0, graph_1.mediaUrl)(i.coverMediaId),
        email: i.publicEmail || null,
        phone: i.publicPhone || null,
        programs: i.programsOffered ?? [],
        officialHandle: i.officialUser && !i.officialUser.suspended ? i.officialUser.handle : null,
        announcements,
        verifiedAt: i.verifiedAt.toISOString(),
        acceptsStaffRequests: i.acceptsStaffRequests,
        acceptsEnrollmentClaims: i.acceptsEnrollmentClaims,
        viewer: {
            membership: membership ? (membership.status === "ACTIVE" && membership.expiresAt && membership.expiresAt <= new Date() ? "EXPIRED" : membership.status) : null,
            student: !!student,
            claim: claim?.status ?? null,
        },
    };
}
//# sourceMappingURL=directory.js.map