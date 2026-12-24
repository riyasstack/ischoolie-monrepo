"use strict";
/**
 * What a post is worth in the feed (feed.ts). Plain word lists, so anyone can see why a post was
 * lifted or not:
 *   important  announcements, deadlines, results, timetables, holidays…
 *   future     exams, admissions, scholarships, internships, careers…
 *   learning   studying, lessons, notes, subjects, projects, books… plus the keywords of the
 *              network's own learning interests (science, technology…)
 * and, separately, extraordinary: a real achievement (won a prize, selected for, medal, olympiad,
 * scholarship, published…). Words match whole ("class" doesn't match "classy"); hashtags match
 * too, with a trailing year dropped (#jee2027 is "jee") and longer words as prefixes
 * (#studytips is "study").
 *
 * Separately again, yours: the subjects and goals you chose in the welcome step (personalWords,
 * personalMatcher), with the usual other words for the ready-made ones ("Maths" finds "algebra").
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.LEARNING_CATEGORIES = void 0;
exports.feedClassifier = feedClassifier;
exports.personalWords = personalWords;
exports.personalMatcher = personalMatcher;
const IMPORTANT = [
    "announcement", "announcements", "announcing", "important", "notice", "reminder", "deadline", "deadlines",
    "last date", "urgent", "timetable", "time table", "schedule", "holiday", "holidays", "circular",
    "registration", "registrations", "register", "postponed", "rescheduled", "cancelled", "canceled", "results",
    "admit card", "hall ticket", "date sheet", "datesheet", "safety", "emergency", "parent-teacher", "ptm",
];
const FUTURE = [
    "future", "career", "careers", "college", "colleges", "university", "universities", "admission", "admissions",
    "apply", "application", "applications", "scholarship", "scholarships", "internship", "internships", "jobs",
    "job fair", "job offer", "placement", "placements", "entrance", "exam", "exams", "board exam", "board exams",
    "jee", "neet", "cuet", "upsc", "gre", "gmat", "ielts", "toefl", "cbse", "icse", "cutoff", "cut-off",
    "counselling", "counseling", "degree", "resume", "interview", "mentor", "mentorship", "skills", "pariksha",
];
const LEARNING = [
    "learn", "learning", "learned", "learnt", "study", "studying", "studied", "studies", "lesson", "lessons",
    "lecture", "lectures", "notes", "homework", "assignment", "assignments", "tutorial", "tutorials", "revision",
    "revise", "revising", "syllabus", "chapter", "chapters", "quiz", "quizzes", "problem set", "worksheet",
    "experiment", "experiments", "lab", "laboratory", "research", "project", "projects", "science", "science fair",
    "math", "maths", "mathematics", "algebra", "geometry", "calculus", "trigonometry", "statistics", "physics",
    "chemistry", "biology", "history", "geography", "economics", "civics", "grammar", "vocabulary", "literature",
    "coding", "programming", "python", "javascript", "algorithm", "algorithms", "computer science",
    "machine learning", "artificial intelligence", "robotics", "astronomy", "book club", "books", "reading list",
    "library", "webinar", "workshop", "seminar", "teacher", "teachers", "teaching", "explained", "padhai",
];
/** Regular-expression pieces (lower case): each is a real achievement, not just a happy post. */
const ACHIEVEMENT = [
    "won (?:[\\p{L}\\p{N}]+ ){0,2}(?:prize|award|medal|competition|championship|contest|tournament|olympiad|scholarship|hackathon|debate|quiz|race|cup|trophy|title|finals?)",
    "winners?", "champions?", "championship", "(?:first|second|third|1st|2nd|3rd) (?:place|prize|position)",
    "(?:gold|silver|bronze) medal", "medals?", "trophy", "awarded", "award[- ]winning", "olympiad",
    "selected (?:for|in|into|as|to)", "got selected", "qualified (?:for|in|the)",
    "cleared (?:the |my )?(?:exam|jee|neet|cuet|upsc|interview|round|boards?|board exams?)", "topper", "topped",
    "ranked", "all india rank", "(?:air|rank) ?#?\\d+", "scholarship", "published (?:a |my |our )?(?:paper|research|article|book|study)",
    "patent(?:ed)?", "world record", "national record", "finalists?", "(?:accepted|admitted) (?:into|to|at)",
    "(?:national|state|district|international|zonal)[ -]level", "full marks", "perfect score",
];
/** Interests in these categories count as learning (their keywords join the list). */
exports.LEARNING_CATEGORIES = ["science", "technology", "learning", "education", "academics", "careers"];
const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** Whole words or phrases: not inside a longer word, in any alphabet. */
const whole = (pieces) => (pieces.length ? new RegExp(`(?<![\\p{L}\\p{N}_])(?:${pieces.join("|")})(?![\\p{L}\\p{N}_])`, "u") : null);
function wordClass(value, list, extra = []) {
    const spaced = extra.filter((w) => /^[\p{Script=Latin}\p{N} '-]+$/u.test(w));
    const all = [...list, ...spaced];
    const single = all.filter((w) => /^[\p{L}\p{N}]+$/u.test(w));
    return {
        value,
        text: whole(all.map(escape)),
        anywhere: extra.filter((w) => !spaced.includes(w)),
        tags: new Set(single),
        prefixes: single.filter((w) => w.length >= 5),
    };
}
const STATIC = [wordClass("important", IMPORTANT), wordClass("future", FUTURE)];
const ACHIEVED = whole(ACHIEVEMENT);
const tagBase = (tag) => tag.toLowerCase().replace(/^#/, "").replace(/\d+$/, "");
function matches(c, textLower, tags) {
    if (c.text?.test(textLower) || c.anywhere.some((w) => textLower.includes(w)))
        return true;
    return tags.some((tag) => c.tags.has(tag) || c.prefixes.some((p) => tag.startsWith(p)));
}
/** Words people chose. Short Latin ones ("go", "it") would match everywhere; in other scripts two letters are a word. */
function usable(words) {
    return Array.from(new Set(words.map((k) => k.trim().toLowerCase()).filter((k) => k.length >= 3 || (k.length > 0 && !/^[\p{Script=Latin}\p{N} '-]+$/u.test(k)))));
}
/** `interestKeywords`: keywords of the network's learning interests (see LEARNING_CATEGORIES). */
function feedClassifier(interestKeywords = []) {
    const classes = [...STATIC, wordClass("learning", LEARNING, usable(interestKeywords))];
    return {
        value(textLower, hashtags) {
            const tags = (hashtags ?? []).map(tagBase).filter(Boolean);
            for (const c of classes)
                if (matches(c, textLower, tags))
                    return c.value;
            return null;
        },
        achievement(textLower, hashtags) {
            return ACHIEVED.test(textLower) || (hashtags ?? []).some((tag) => ACHIEVED.test(tagBase(tag)));
        },
    };
}
/** The usual other words for the ready-made subjects and goals (shared/src/education.ts). */
const RELATED = {
    maths: ["math", "mathematics", "algebra", "geometry", "calculus", "trigonometry"],
    "social science": ["social studies", "civics", "political science"],
    "computer science": ["computers", "coding", "programming"],
    accountancy: ["accounting", "accounts"],
    "business studies": ["business"],
    arts: ["art", "drawing", "painting"],
    "board exams": ["board exam", "boards"],
    jee: ["iit", "jee main", "jee mains", "jee advanced"],
    neet: ["mbbs", "medical entrance"],
    "college admissions": ["admission", "admissions", "college", "colleges", "university", "universities"],
    "study abroad": ["studying abroad", "ielts", "toefl", "gre"],
    "internships and jobs": ["internship", "job", "placement", "placements"],
    "coding and tech": ["programming", "python", "javascript", "technology", "software", "robotics"],
    "teaching ideas": ["teaching", "lesson plan", "lesson plans", "classroom", "pedagogy"],
};
/**
 * The words to look for, from a person's own subjects and goals: each choice, its usual other
 * words, each part of "A and B", and the singular of a plural ("Olympiads" also finds "olympiad").
 */
function personalWords(choices) {
    const out = new Set();
    for (const choice of choices) {
        const w = choice.trim().toLowerCase();
        if (!w)
            continue;
        for (const x of [w, ...w.split(/\s+(?:and|&)\s+|\s*[,/&]\s*/)]) {
            if (!x)
                continue;
            out.add(x);
            if (/^\p{L}{4,}s$/u.test(x) && !x.endsWith("ss"))
                out.add(x.slice(0, -1));
        }
        for (const x of RELATED[w] ?? [])
            out.add(x);
    }
    return usable([...out]);
}
/** Whether a post is about one of these words (from personalWords): whole words and hashtags, as above. */
function personalMatcher(words) {
    if (!words.length)
        return () => false;
    const c = wordClass("learning", [], [...words]);
    return (textLower, hashtags) => matches(c, textLower, (hashtags ?? []).map(tagBase).filter(Boolean));
}
//# sourceMappingURL=feed-value.js.map