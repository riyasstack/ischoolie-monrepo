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
exports.DEFAULT_PREFERENCES = void 0;
exports.getPreferences = getPreferences;
exports.updatePreferences = updatePreferences;
exports.getSession = getSession;
exports.badges = badges;
exports.listMutedWords = listMutedWords;
exports.addMutedWord = addMutedWord;
exports.removeMutedWord = removeMutedWord;
exports.createReport = createReport;
exports.myReports = myReports;
/**
 * The session summary, unread badges, preferences, muted words and reports. Ported from
 * web/src/server/services/account.ts.
 */
const drizzle_orm_1 = require("drizzle-orm");
const t = __importStar(require("../db/schema"));
const api_error_1 = require("../common/api-error");
const education_1 = require("../accounts/education");
const graph_1 = require("./graph");
const notifications_1 = require("./notifications");
const realtime_1 = require("./realtime");
const messages_1 = require("./messages");
/** The old API reported its DEMO_RETENTION_DAYS default here; kept so the session's shape doesn't change. */
const RETENTION_DAYS = 7;
exports.DEFAULT_PREFERENCES = {
    theme: "DEFAULT", accent: "brand", fontScale: 100, reducedMotion: false, autoplay: true, dataSaver: false,
    showSensitiveMedia: false, altTextReminder: false, timelineMode: "home", notifyLikes: true, notifyReposts: true,
    notifyReplies: true, notifyMentions: true, notifyFollows: true, notifyQuotes: true, filterNotFollowing: false,
    filterNoAvatar: false, showReadReceipts: true, searchHideSensitive: true,
};
async function preferencesRow(s) {
    const [row] = await s.tx
        .insert(t.preferences)
        .values({ userId: s.ctx.actor.id, workspaceId: s.ctx.workspace.id, updatedAt: new Date() })
        .onConflictDoNothing()
        .returning();
    if (row)
        return row;
    const [existing] = await s.tx.select().from(t.preferences).where((0, drizzle_orm_1.eq)(t.preferences.userId, s.ctx.actor.id)).limit(1);
    return existing;
}
async function getPreferences(s) {
    // Guests and people without full access have no profile row to use: defaults, no writes.
    if (!s.ctx.member)
        return { ...exports.DEFAULT_PREFERENCES };
    const p = await preferencesRow(s);
    return {
        theme: p.theme,
        accent: p.accent,
        fontScale: p.fontScale,
        reducedMotion: p.reducedMotion,
        autoplay: p.autoplay,
        dataSaver: p.dataSaver,
        showSensitiveMedia: p.showSensitiveMedia,
        altTextReminder: p.altTextReminder,
        timelineMode: p.timelineMode === "latest" ? "latest" : "home",
        notifyLikes: p.notifyLikes,
        notifyReposts: p.notifyReposts,
        notifyReplies: p.notifyReplies,
        notifyMentions: p.notifyMentions,
        notifyFollows: p.notifyFollows,
        notifyQuotes: p.notifyQuotes,
        filterNotFollowing: p.filterNotFollowing,
        filterNoAvatar: p.filterNoAvatar,
        showReadReceipts: p.showReadReceipts,
        searchHideSensitive: p.searchHideSensitive,
    };
}
async function updatePreferences(s, patch) {
    await preferencesRow(s);
    await s.tx.update(t.preferences).set({ ...patch, updatedAt: new Date() }).where((0, drizzle_orm_1.eq)(t.preferences.userId, s.ctx.actor.id));
    return getPreferences(s);
}
/** Members also hear whether they still have the welcome step to do (needsEducation). */
async function getSession(s) {
    const [ws] = await s.tx.select({ createdAt: t.demoWorkspace.createdAt }).from(t.demoWorkspace).where((0, drizzle_orm_1.eq)(t.demoWorkspace.id, s.ctx.workspace.id)).limit(1);
    const common = {
        // Kept for the session's shape: there is only one mode now, with sign-in.
        mode: "live",
        viewer: s.ctx.viewer,
        account: s.ctx.session ? { email: s.ctx.session.email, emailVerified: s.ctx.session.emailVerified } : null,
        authEnabled: true,
        realtime: (0, realtime_1.realtimeOn)() ? "socket" : "off",
        workspace: {
            id: s.ctx.workspace.id,
            createdAt: (ws?.createdAt ?? new Date(0)).toISOString(),
            expiresAt: null,
            retentionDays: RETENTION_DAYS,
        },
        capabilities: { switchActor: false, resetWorkspace: false },
    };
    if (!s.ctx.member) {
        const p = s.ctx.profile;
        return {
            ...common,
            actor: {
                id: p?.id ?? s.ctx.actor.id,
                handle: p?.handle ?? "",
                displayName: p ? p.displayName : s.ctx.viewer === "onboarding" ? "New account" : "Guest",
                avatarUrl: null,
                isProtected: false,
                demoTeamBadge: false,
                institution: null,
                dmPolicy: "EVERYONE",
            },
            preferences: { ...exports.DEFAULT_PREFERENCES },
            badges: { notifications: 0, messages: 0, followRequests: 0 },
        };
    }
    const g = await (0, graph_1.loadViewerGraph)(s.tx, s.ctx);
    const user = await s.tx.query.user.findFirst({ where: (0, drizzle_orm_1.eq)(t.user.id, s.ctx.actor.id), columns: { ...graph_1.userColumns, dmPolicy: true }, with: graph_1.userWith });
    const prefs = await getPreferences(s);
    const notifications = await (0, notifications_1.unreadNotificationCount)(s, g);
    const messages = await (0, messages_1.unreadConversationCount)(s);
    const followRequests = await followRequestCount(s);
    return {
        ...common,
        actor: { ...(0, graph_1.toUserDTO)(user), isProtected: user.isProtected, dmPolicy: user.dmPolicy },
        preferences: prefs,
        badges: { notifications, messages, followRequests },
        needsEducation: await (0, education_1.needsEducation)(s),
    };
}
async function followRequestCount(s) {
    const [{ n }] = (await s.tx
        .select({ n: (0, drizzle_orm_1.count)() })
        .from(t.followRequest)
        .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.followRequest.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.eq)(t.followRequest.targetId, s.ctx.actor.id))));
    return Number(n);
}
async function badges(s) {
    if (!s.ctx.member)
        return { notifications: 0, messages: 0, followRequests: 0 };
    const g = await (0, graph_1.loadViewerGraph)(s.tx, s.ctx);
    const notifications = await (0, notifications_1.unreadNotificationCount)(s, g);
    const messages = await (0, messages_1.unreadConversationCount)(s);
    const followRequests = await followRequestCount(s);
    return { notifications, messages, followRequests };
}
// ------------------------------ muted words -------------------------------------
async function listMutedWords(s) {
    const rows = await s.tx
        .select()
        .from(t.mutedWord)
        .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.mutedWord.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.eq)(t.mutedWord.userId, s.ctx.actor.id)))
        .orderBy((0, drizzle_orm_1.desc)(t.mutedWord.createdAt));
    const now = Date.now();
    return rows.map((r) => ({
        id: r.id,
        phrase: r.phrase,
        inHome: r.inHome,
        inNotifications: r.inNotifications,
        expiresAt: r.expiresAt?.toISOString() ?? null,
        expired: !!r.expiresAt && r.expiresAt.getTime() <= now,
    }));
}
async function addMutedWord(s, d) {
    if (!d.inHome && !d.inNotifications)
        throw (0, api_error_1.invalid)("Choose at least one place to mute this in.");
    const [{ n }] = (await s.tx.select({ n: (0, drizzle_orm_1.count)() }).from(t.mutedWord).where((0, drizzle_orm_1.eq)(t.mutedWord.userId, s.ctx.actor.id)));
    if (Number(n) >= 200)
        throw (0, api_error_1.invalid)("You can mute up to 200 words.");
    const expiresAt = d.durationHours ? new Date(Date.now() + d.durationHours * 3600_000) : null;
    await s.tx
        .insert(t.mutedWord)
        .values({
        id: crypto.randomUUID().replace(/-/g, ""),
        workspaceId: s.ctx.workspace.id,
        userId: s.ctx.actor.id,
        phrase: d.phrase,
        phraseLower: d.phrase.toLowerCase(),
        inHome: d.inHome,
        inNotifications: d.inNotifications,
        expiresAt,
    })
        .onConflictDoUpdate({ target: [t.mutedWord.userId, t.mutedWord.phraseLower], set: { inHome: d.inHome, inNotifications: d.inNotifications, expiresAt } });
    return listMutedWords(s);
}
async function removeMutedWord(s, id) {
    const r = await s.tx
        .delete(t.mutedWord)
        .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.mutedWord.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.eq)(t.mutedWord.userId, s.ctx.actor.id), (0, drizzle_orm_1.eq)(t.mutedWord.id, id)))
        .returning({ id: t.mutedWord.id });
    if (!r.length)
        throw (0, api_error_1.notFound)("That muted word");
    return listMutedWords(s);
}
// ------------------------------ reports -----------------------------------------
/** Persists a report and returns a truthful receipt. No automated moderation decision is made, and none is claimed. */
async function createReport(s, d) {
    await s.limit(`report:${s.ctx.actor.id}`, 30, 3600);
    const ws = s.ctx.workspace.id;
    const exists = async (table) => (await s.tx.select({ id: table.id }).from(table).where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(table.workspaceId, ws), (0, drizzle_orm_1.eq)(table.id, d.targetId))).limit(1)).length > 0;
    const found = d.targetType === "POST"
        ? await exists(t.post)
        : d.targetType === "USER"
            ? await exists(t.user)
            : d.targetType === "LIST"
                ? await exists(t.list)
                : (await s.tx
                    .select({ id: t.message.id })
                    .from(t.message)
                    .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.message.workspaceId, ws), (0, drizzle_orm_1.eq)(t.message.id, d.targetId), (0, drizzle_orm_1.sql) `EXISTS (SELECT 1 FROM ${t.participant} p WHERE p."conversationId" = ${t.message.conversationId} AND p."userId" = ${s.ctx.actor.id})`))
                    .limit(1)).length > 0;
    if (!found)
        throw (0, api_error_1.notFound)("The reported item");
    const [r] = await s.tx
        .insert(t.report)
        .values({ id: crypto.randomUUID().replace(/-/g, ""), workspaceId: ws, reporterId: s.ctx.actor.id, targetType: d.targetType, targetId: d.targetId, category: d.category, details: d.details })
        .returning();
    return { id: r.id, status: "received", createdAt: r.createdAt.toISOString() };
}
async function myReports(s) {
    const rows = await s.tx
        .select()
        .from(t.report)
        .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(t.report.workspaceId, s.ctx.workspace.id), (0, drizzle_orm_1.eq)(t.report.reporterId, s.ctx.actor.id)))
        .orderBy((0, drizzle_orm_1.desc)(t.report.createdAt))
        .limit(50);
    return rows.map((r) => ({ id: r.id, targetType: r.targetType, category: r.category, status: r.status, createdAt: r.createdAt.toISOString() }));
}
//# sourceMappingURL=account.js.map