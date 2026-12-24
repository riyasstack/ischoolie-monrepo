"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.authorAccess = authorAccess;
exports.postAccess = postAccess;
exports.filteredFromFeeds = filteredFromFeeds;
exports.filteredFromNotifications = filteredFromNotifications;
exports.matches = matches;
exports.replyEligibility = replyEligibility;
exports.canInteract = canInteract;
exports.canViewProfileContent = canViewProfileContent;
exports.canRepost = canRepost;
function authorAccess(v, author) {
    if (author.id === v.id)
        return "ok";
    if (author.suspended)
        return "suspended";
    if (v.blockedBy.has(author.id))
        return "blocked_by";
    if (v.blocking.has(author.id))
        return "blocked";
    if (author.isProtected && !v.following.has(author.id))
        return "protected";
    return "ok";
}
function postAccess(v, post) {
    if (post.deletedAt)
        return "deleted";
    return authorAccess(v, post.author);
}
/** Whether a post should be filtered from the viewer's feeds (Home, Latest, lists, topics). */
function filteredFromFeeds(v, post) {
    if (post.authorId === v.id)
        return false;
    if (v.muting.has(post.authorId))
        return true;
    return v.mutedWords.some((w) => w.inHome && matches(post.textLower, w.phraseLower));
}
function filteredFromNotifications(v, actorId, textLower) {
    if (v.muting.has(actorId) || v.blocking.has(actorId) || v.blockedBy.has(actorId))
        return true;
    if (!textLower)
        return false;
    return v.mutedWords.some((w) => w.inNotifications && matches(textLower, w.phraseLower));
}
const WORD_CHAR = /^[\p{L}\p{N}_]$/u;
/**
 * Whether a muted phrase appears in the text as whole words, not inside a longer word (in any
 * alphabet). Hashtags and handles match anywhere. Same results as the old app's regular
 * expression, without building one from what people type.
 */
function matches(textLower, phraseLower) {
    if (phraseLower.startsWith("#") || phraseLower.startsWith("@"))
        return textLower.includes(phraseLower);
    for (let i = textLower.indexOf(phraseLower); i !== -1; i = textLower.indexOf(phraseLower, i + 1)) {
        const before = i === 0 ? "" : Array.from(textLower.slice(Math.max(0, i - 2), i)).pop();
        const end = i + phraseLower.length;
        const after = end >= textLower.length ? "" : String.fromCodePoint(textLower.codePointAt(end));
        if (!WORD_CHAR.test(before) && !WORD_CHAR.test(after))
            return true;
    }
    return false;
}
/**
 * Reply eligibility, evaluated against the conversation root's audience setting
 * (the August 2020 conversation settings):
 *  EVERYONE  — anyone who can see the post.
 *  FOLLOWING — people the root author follows, plus people mentioned.
 *  MENTIONED — only people mentioned in the root post.
 * The root author can always reply in their own conversation.
 */
function replyEligibility(v, root, rootAuthor) {
    const access = authorAccess(v, rootAuthor);
    if (access !== "ok")
        return { ok: false, reason: "You can’t reply to this conversation." };
    if (root.authorId === v.id)
        return { ok: true, reason: null };
    if (root.replyAudience === "EVERYONE")
        return { ok: true, reason: null };
    const mentioned = root.mentionIds.includes(v.id);
    if (root.replyAudience === "MENTIONED") {
        return mentioned ? { ok: true, reason: null } : { ok: false, reason: "Only people mentioned can reply." };
    }
    // FOLLOWING: does the root author follow the viewer? (v.followers = people who follow the viewer)
    const authorFollowsViewer = root.authorFollowing ? root.authorFollowing.has(v.id) : v.followers.has(root.authorId);
    return authorFollowsViewer || mentioned
        ? { ok: true, reason: null }
        : { ok: false, reason: "Only people the author follows can reply." };
}
/** Whether the viewer may interact (like/repost/quote/bookmark) with an author's post. */
function canInteract(v, author) {
    return authorAccess(v, author) === "ok";
}
/** Profile-level content gate (posts, media, likes, connections). */
function canViewProfileContent(v, author) {
    return authorAccess(v, author) === "ok";
}
/** Protected posts cannot be reposted by anyone, including their author (legacy rule). */
function canRepost(v, author) {
    return canInteract(v, author) && !author.isProtected;
}
//# sourceMappingURL=policy.js.map