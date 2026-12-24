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
exports.getEducation = getEducation;
exports.saveEducation = saveEducation;
exports.needsEducation = needsEducation;
exports.feedWords = feedWords;
/**
 * The welcome step's details (docs/WELCOME.md; routes in education.controller.ts): who you are in
 * education, and, if you chose to say, your class or year, subjects, goals and school. Only you
 * can read them (row-level security, drizzle/0011_education_security.sql). The session says when
 * a member still has to answer (needsEducation), and the Feed reads your subjects and goals to
 * put matching posts higher for you (social/feed.ts).
 */
const drizzle_orm_1 = require("drizzle-orm");
const t = __importStar(require("../db/schema"));
const EMPTY = { role: null, classYear: null, subjects: [], goals: [], school: null };
const toDTO = (r) => r
    ? { role: r.role, classYear: r.classYear ?? null, subjects: r.subjects, goals: r.goals, school: r.school }
    : { ...EMPTY };
async function row(s) {
    const [r] = await s.tx.select().from(t.accountEducation).where((0, drizzle_orm_1.eq)(t.accountEducation.userId, s.ctx.actor.id)).limit(1);
    return r;
}
async function getEducation(s) {
    return toDTO(await row(s));
}
async function saveEducation(s, input) {
    await s.limit(`education:${s.ctx.actor.id}`, 30, 3600, "Too many changes. Wait a while and try again.");
    const values = { role: input.role, classYear: input.classYear, subjects: input.subjects, goals: input.goals, school: input.school };
    const [saved] = await s.tx
        .insert(t.accountEducation)
        .values({ userId: s.ctx.actor.id, workspaceId: s.ctx.workspace.id, ...values })
        .onConflictDoUpdate({ target: t.accountEducation.userId, set: { ...values, updatedAt: (0, drizzle_orm_1.sql) `CURRENT_TIMESTAMP` } })
        .returning();
    return toDTO(saved);
}
/** Whether this member still has to do the welcome step. */
async function needsEducation(s) {
    const [r] = await s.tx.select({ role: t.accountEducation.role }).from(t.accountEducation).where((0, drizzle_orm_1.eq)(t.accountEducation.userId, s.ctx.actor.id)).limit(1);
    return !r;
}
/** The viewer's own subjects and goals, for the Feed (empty for visitors and anyone who skipped them). */
async function feedWords(s) {
    if (!s.ctx.member)
        return [];
    const r = await row(s);
    return r ? [...r.subjects, ...r.goals] : [];
}
//# sourceMappingURL=education.js.map