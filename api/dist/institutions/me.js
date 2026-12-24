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
exports.myWorkspaces = myWorkspaces;
/** Every institution relationship of the signed-in account, for the workspace switcher. Ported from web/src/server/institutions/me.ts. */
const drizzle_orm_1 = require("drizzle-orm");
const t = __importStar(require("../db/schema"));
const graph_1 = require("../social/graph");
const access_1 = require("./access");
const inst = { columns: { id: true, slug: true, name: true, status: true, logoMediaId: true } };
async function myWorkspaces(s) {
    const ws = s.ctx.workspace.id;
    const me = s.ctx.actor.id;
    const notRevoked = (col) => (0, drizzle_orm_1.inArray)(col, s.tx.select({ id: t.institution.id }).from(t.institution).where((0, drizzle_orm_1.ne)(t.institution.status, "REVOKED")));
    const memberships = await s.tx.query.institutionMembership.findMany({
        where: (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.institutionMembership.workspaceId, ws), (0, drizzle_orm_1.eq)(t.institutionMembership.userId, me), (0, drizzle_orm_1.or)((0, drizzle_orm_1.inArray)(t.institutionMembership.status, ["INVITED", "REQUESTED", "SUSPENDED", "REJECTED"]), (0, access_1.activeMembership)()), notRevoked(t.institutionMembership.institutionId)),
        with: { institution: inst },
        orderBy: [(0, drizzle_orm_1.asc)(t.institutionMembership.createdAt)],
    });
    const students = await s.tx.query.studentRecord.findMany({
        where: (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.studentRecord.workspaceId, ws), (0, drizzle_orm_1.eq)(t.studentRecord.userId, me), notRevoked(t.studentRecord.institutionId)),
        with: { institution: inst },
    });
    const claims = await s.tx.query.enrollmentClaim.findMany({
        where: (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.enrollmentClaim.workspaceId, ws), (0, drizzle_orm_1.eq)(t.enrollmentClaim.userId, me), (0, drizzle_orm_1.inArray)(t.enrollmentClaim.status, ["PENDING", "NEEDS_INFO", "REJECTED"])),
        with: { institution: inst },
        orderBy: [(0, drizzle_orm_1.desc)(t.enrollmentClaim.createdAt)],
        limit: 10,
    });
    const guardians = await s.tx.query.guardianLink.findMany({
        where: (0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.guardianLink.workspaceId, ws), (0, drizzle_orm_1.eq)(t.guardianLink.guardianId, me), (0, drizzle_orm_1.inArray)(t.guardianLink.status, ["PENDING_REVIEW", "ACTIVE"]), notRevoked(t.guardianLink.institutionId)),
        with: { institution: inst, student: { columns: { fullName: true } } },
    });
    const applications = await s.tx
        .select()
        .from(t.institutionApplication)
        .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.institutionApplication.workspaceId, ws), (0, drizzle_orm_1.eq)(t.institutionApplication.applicantId, me), (0, drizzle_orm_1.notInArray)(t.institutionApplication.status, ["APPROVED", "WITHDRAWN"])))
        .orderBy((0, drizzle_orm_1.desc)(t.institutionApplication.updatedAt))
        .limit(10);
    const platform = await (0, access_1.platformRole)(s);
    const i = (x) => ({ id: x.id, slug: x.slug, name: x.name, status: x.status, logoUrl: (0, graph_1.mediaUrl)(x.logoMediaId) });
    return {
        staff: memberships.map((m) => ({ id: m.id, status: m.status, title: m.title, note: m.status === "REJECTED" ? m.reviewNote : "", institution: i(m.institution) })),
        student: students.map((x) => ({ status: x.status, institution: i(x.institution) })),
        claims: claims.map((c) => ({ id: c.id, status: c.status, message: c.reviewMessage, institution: i(c.institution) })),
        // The child's name appears only once the link is verified.
        guardian: guardians.map((g) => ({ id: g.id, status: g.status, student: g.status === "ACTIVE" ? g.student.fullName : null, institution: i(g.institution) })),
        applications: applications.map((a) => ({ id: a.id, name: a.name || "Untitled application", status: a.status, kind: a.kind })),
        platform,
    };
}
//# sourceMappingURL=me.js.map