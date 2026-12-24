"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.accountSchema = exports.preferencesSchema = exports.reportSchema = exports.mutedWordSchema = exports.altSchema = exports.messageSchema = exports.momentSchema = exports.listSchema = exports.profileSchema = exports.scheduleSchema = exports.draftSchema = exports.createPostSchema = exports.composeSchema = exports.replyAudienceSchema = exports.composeItemSchema = exports.pollSchema = exports.idSchema = void 0;
/** Validation shared by client forms and server handlers. */
const zod_1 = require("zod");
const text_1 = require("./text");
const id = zod_1.z.string().min(1).max(64).regex(/^[A-Za-z0-9_-]+$/, "Invalid id");
exports.idSchema = id;
exports.pollSchema = zod_1.z.object({
    choices: zod_1.z
        .array(zod_1.z.string().transform((s) => (0, text_1.normalizeText)(s).trim()))
        .min(2, "Polls need at least 2 choices.")
        .max(4, "Polls can have up to 4 choices.")
        .refine((c) => c.every((x) => (0, text_1.graphemeLength)(x) >= 1 && (0, text_1.graphemeLength)(x) <= text_1.POLL_CHOICE_MAX), `Each choice must be 1–${text_1.POLL_CHOICE_MAX} characters.`)
        .refine((c) => new Set(c.map((x) => x.toLowerCase())).size === c.length, "Poll choices must be different."),
    durationMinutes: zod_1.z.number().int().min(5, "Polls must last at least 5 minutes.").max(7 * 24 * 60, "Polls can last up to 7 days."),
});
exports.composeItemSchema = zod_1.z
    .object({
    text: zod_1.z.string().max(4000).transform(text_1.normalizeText),
    mediaIds: zod_1.z.array(id).max(4, "Up to 4 attachments.").default([]),
    poll: exports.pollSchema.nullable().default(null),
})
    .superRefine((item, ctx) => {
    const parsed = (0, text_1.parsePostText)(item.text);
    if (!parsed.valid && !parsed.empty)
        ctx.addIssue({ code: "custom", message: `Posts are limited to 280 characters (this one is ${parsed.weightedLength}).`, path: ["text"] });
    if (parsed.empty && item.mediaIds.length === 0 && !item.poll)
        ctx.addIssue({ code: "custom", message: "Write something or add media.", path: ["text"] });
    if (item.poll && item.mediaIds.length)
        ctx.addIssue({ code: "custom", message: "Polls can’t be combined with photos, GIFs or videos.", path: ["poll"] });
    if (item.poll && parsed.empty)
        ctx.addIssue({ code: "custom", message: "Add a question to your poll.", path: ["text"] });
});
exports.replyAudienceSchema = zod_1.z.enum(["EVERYONE", "FOLLOWING", "MENTIONED"]);
exports.composeSchema = zod_1.z.object({
    items: zod_1.z.array(exports.composeItemSchema).min(1).max(25, "Threads can have up to 25 posts."),
    replyAudience: exports.replyAudienceSchema.default("EVERYONE"),
    replyToId: id.nullable().default(null),
    quotedPostId: id.nullable().default(null),
});
exports.createPostSchema = exports.composeSchema.extend({
    clientKey: zod_1.z.string().min(8).max(64).regex(/^[A-Za-z0-9_-]+$/),
});
exports.draftSchema = zod_1.z.object({
    payload: zod_1.z.object({
        items: zod_1.z.array(zod_1.z.object({ text: zod_1.z.string().max(4000), mediaIds: zod_1.z.array(id).max(4).default([]), poll: zod_1.z.object({ choices: zod_1.z.array(zod_1.z.string().max(100)).max(4), durationMinutes: zod_1.z.number().int() }).nullable().default(null) })).min(1).max(25),
        replyAudience: exports.replyAudienceSchema.default("EVERYONE"),
        replyToId: id.nullable().default(null),
        quotedPostId: id.nullable().default(null),
    }),
});
exports.scheduleSchema = zod_1.z.object({
    payload: exports.composeSchema,
    scheduledFor: zod_1.z.string().datetime({ offset: true }),
    timezone: zod_1.z.string().min(1).max(64).refine((tz) => {
        try {
            new Intl.DateTimeFormat("en-US", { timeZone: tz });
            return true;
        }
        catch {
            return false;
        }
    }, "Unknown time zone."),
});
const optionalUrl = zod_1.z
    .string()
    .max(text_1.WEBSITE_MAX, `Website must be ${text_1.WEBSITE_MAX} characters or fewer.`)
    .transform((s) => s.trim())
    .refine((s) => s === "" || !!(0, text_1.safeHref)(s), "Enter a valid http(s) website address.")
    .transform((s) => (s === "" ? "" : (0, text_1.safeHref)(s)));
exports.profileSchema = zod_1.z.object({
    displayName: zod_1.z
        .string()
        .transform((s) => (0, text_1.normalizeText)(s).replace(/\n/g, " ").trim())
        .refine((s) => (0, text_1.graphemeLength)(s) >= 1, "Name can’t be blank.")
        .refine((s) => (0, text_1.graphemeLength)(s) <= text_1.NAME_MAX, `Name must be ${text_1.NAME_MAX} characters or fewer.`),
    bio: zod_1.z.string().transform((s) => (0, text_1.normalizeText)(s).trim()).refine((s) => (0, text_1.graphemeLength)(s) <= text_1.BIO_MAX, `Bio must be ${text_1.BIO_MAX} characters or fewer.`),
    location: zod_1.z.string().transform((s) => (0, text_1.normalizeText)(s).replace(/\n/g, " ").trim()).refine((s) => (0, text_1.graphemeLength)(s) <= text_1.LOCATION_MAX, `Location must be ${text_1.LOCATION_MAX} characters or fewer.`),
    website: optionalUrl,
    avatarMediaId: id.nullable(),
    bannerMediaId: id.nullable(),
});
exports.listSchema = zod_1.z.object({
    name: zod_1.z.string().transform((s) => (0, text_1.normalizeText)(s).replace(/\n/g, " ").trim()).refine((s) => (0, text_1.graphemeLength)(s) >= 1 && (0, text_1.graphemeLength)(s) <= text_1.LIST_NAME_MAX, `Name must be 1–${text_1.LIST_NAME_MAX} characters.`),
    description: zod_1.z.string().transform((s) => (0, text_1.normalizeText)(s).trim()).refine((s) => (0, text_1.graphemeLength)(s) <= text_1.LIST_DESC_MAX, `Description must be ${text_1.LIST_DESC_MAX} characters or fewer.`),
    isPrivate: zod_1.z.boolean(),
    bannerMediaId: id.nullable().default(null),
});
exports.momentSchema = zod_1.z.object({
    title: zod_1.z.string().transform((s) => (0, text_1.normalizeText)(s).replace(/\n/g, " ").trim()).refine((s) => (0, text_1.graphemeLength)(s) >= 1 && (0, text_1.graphemeLength)(s) <= text_1.MOMENT_TITLE_MAX, `Title must be 1–${text_1.MOMENT_TITLE_MAX} characters.`),
    description: zod_1.z.string().transform((s) => (0, text_1.normalizeText)(s).trim()).refine((s) => (0, text_1.graphemeLength)(s) <= text_1.MOMENT_DESC_MAX, `Description must be ${text_1.MOMENT_DESC_MAX} characters or fewer.`),
    coverMediaId: id.nullable().default(null),
    postIds: zod_1.z.array(id).max(100).default([]),
});
exports.messageSchema = zod_1.z.object({
    text: zod_1.z.string().max(text_1.DM_MAX * 2).transform(text_1.normalizeText).refine((s) => Array.from(s).length <= text_1.DM_MAX, `Messages are limited to ${text_1.DM_MAX} characters.`),
    mediaIds: zod_1.z.array(id).max(1).default([]),
    sharedPostId: id.nullable().default(null),
    clientKey: zod_1.z.string().min(8).max(64).regex(/^[A-Za-z0-9_-]+$/),
});
exports.altSchema = zod_1.z.object({ alt: zod_1.z.string().max(text_1.ALT_MAX * 2).transform((s) => (0, text_1.normalizeText)(s).trim()).refine((s) => (0, text_1.graphemeLength)(s) <= text_1.ALT_MAX, `Descriptions are limited to ${text_1.ALT_MAX} characters.`) });
exports.mutedWordSchema = zod_1.z.object({
    phrase: zod_1.z.string().transform((s) => (0, text_1.normalizeText)(s).replace(/\n/g, " ").trim()).refine((s) => s.length >= 1 && (0, text_1.graphemeLength)(s) <= text_1.MUTED_WORD_MAX, `Enter 1–${text_1.MUTED_WORD_MAX} characters.`),
    inHome: zod_1.z.boolean().default(true),
    inNotifications: zod_1.z.boolean().default(true),
    durationHours: zod_1.z.number().int().min(0).max(24 * 30).nullable().default(null),
});
exports.reportSchema = zod_1.z.object({
    targetType: zod_1.z.enum(["POST", "USER", "MESSAGE", "LIST"]),
    targetId: id,
    category: zod_1.z.enum(["spam", "abusive", "harassment", "hateful", "self_harm", "violent", "sensitive_media", "impersonation", "private_info", "misleading", "not_interested"]),
    details: zod_1.z.string().max(1000).default("").transform((s) => (0, text_1.normalizeText)(s).trim()),
});
exports.preferencesSchema = zod_1.z
    .object({
    theme: zod_1.z.enum(["DEFAULT", "DIM", "LIGHTS_OUT"]),
    accent: zod_1.z.enum(["brand", "yellow", "pink", "purple", "orange", "green"]),
    fontScale: zod_1.z.number().int().min(85).max(125),
    reducedMotion: zod_1.z.boolean(),
    autoplay: zod_1.z.boolean(),
    dataSaver: zod_1.z.boolean(),
    showSensitiveMedia: zod_1.z.boolean(),
    altTextReminder: zod_1.z.boolean(),
    timelineMode: zod_1.z.enum(["home", "latest"]),
    notifyLikes: zod_1.z.boolean(),
    notifyReposts: zod_1.z.boolean(),
    notifyReplies: zod_1.z.boolean(),
    notifyMentions: zod_1.z.boolean(),
    notifyFollows: zod_1.z.boolean(),
    notifyQuotes: zod_1.z.boolean(),
    filterNotFollowing: zod_1.z.boolean(),
    filterNoAvatar: zod_1.z.boolean(),
    showReadReceipts: zod_1.z.boolean(),
    searchHideSensitive: zod_1.z.boolean(),
})
    .partial();
exports.accountSchema = zod_1.z.object({
    isProtected: zod_1.z.boolean().optional(),
    dmPolicy: zod_1.z.enum(["EVERYONE", "FOLLOWING"]).optional(),
    handle: zod_1.z.string().optional(),
});
//# sourceMappingURL=schemas.js.map