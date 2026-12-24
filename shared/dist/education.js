"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.educationSchema = exports.SCHOOL_MAX = exports.EDUCATION_ITEM_MAX = exports.EDUCATION_LIST_MAX = exports.GOAL_SUGGESTIONS = exports.SUBJECT_SUGGESTIONS = exports.CLASS_YEAR_LABELS = exports.CLASS_YEARS = exports.ROLE_LABELS = exports.EDUCATION_ROLES = void 0;
/**
 * The welcome step (docs/WELCOME.md): who someone is in education, asked once when they join, on
 * the website and in the app. Only "I am a…" is required; the rest can be skipped. Private: only
 * they can see it, and the Feed uses their subjects and goals only to put matching posts higher
 * for them. The new API only, so this file has no copy in web/src/shared
 * (scripts/check-shared-copy.mjs).
 */
const zod_1 = require("zod");
const text_1 = require("./text");
exports.EDUCATION_ROLES = ["student", "teacher", "parent", "staff", "other"];
exports.ROLE_LABELS = {
    student: "Student",
    teacher: "Teacher",
    parent: "Parent or guardian",
    staff: "School or college staff",
    other: "Something else",
};
/** Class or year: school classes, then college years. Stored as these keys. */
exports.CLASS_YEARS = [
    "class-1-5", "class-6", "class-7", "class-8", "class-9", "class-10", "class-11", "class-12",
    "college-1", "college-2", "college-3", "college-4", "postgraduate", "other",
];
exports.CLASS_YEAR_LABELS = {
    "class-1-5": "Class 1–5",
    "class-6": "Class 6",
    "class-7": "Class 7",
    "class-8": "Class 8",
    "class-9": "Class 9",
    "class-10": "Class 10",
    "class-11": "Class 11",
    "class-12": "Class 12",
    "college-1": "College 1st year",
    "college-2": "College 2nd year",
    "college-3": "College 3rd year",
    "college-4": "College 4th year or more",
    postgraduate: "Postgraduate",
    other: "Other",
};
/** Ready-made choices; people can add their own too. */
exports.SUBJECT_SUGGESTIONS = [
    "Maths", "Physics", "Chemistry", "Biology", "Science", "English", "Hindi", "Social science", "History", "Geography",
    "Economics", "Computer science", "Accountancy", "Business studies", "Arts", "Music", "Sports",
];
exports.GOAL_SUGGESTIONS = [
    "Board exams", "JEE", "NEET", "CUET", "Olympiads", "Scholarships", "College admissions", "Study abroad",
    "Internships and jobs", "Coding and tech", "Teaching ideas",
];
/** Up to this many subjects, and as many goals. */
exports.EDUCATION_LIST_MAX = 12;
exports.EDUCATION_ITEM_MAX = 40;
exports.SCHOOL_MAX = 120;
const tidy = (s) => (0, text_1.normalizeText)(s).replace(/\s+/g, " ").trim();
const item = zod_1.z
    .string()
    .max(exports.EDUCATION_ITEM_MAX * 4)
    .transform(tidy)
    .refine((s) => (0, text_1.graphemeLength)(s) >= 1 && (0, text_1.graphemeLength)(s) <= exports.EDUCATION_ITEM_MAX, `Each one is 1–${exports.EDUCATION_ITEM_MAX} characters.`);
/** The same one twice ("maths", "Maths") counts once. */
const list = (what) => zod_1.z
    .array(item)
    .max(exports.EDUCATION_LIST_MAX, `Up to ${exports.EDUCATION_LIST_MAX} ${what}.`)
    .transform((xs) => xs.filter((x, i) => xs.findIndex((y) => y.toLowerCase() === x.toLowerCase()) === i));
/** PUT /v1/me/education. */
exports.educationSchema = zod_1.z
    .object({
    role: zod_1.z.enum(exports.EDUCATION_ROLES, { error: "Choose what describes you." }),
    classYear: zod_1.z.enum(exports.CLASS_YEARS).nullable().default(null),
    subjects: list("subjects").default([]),
    goals: list("goals").default([]),
    school: zod_1.z
        .string()
        .max(exports.SCHOOL_MAX * 4)
        .transform(tidy)
        .refine((s) => (0, text_1.graphemeLength)(s) <= exports.SCHOOL_MAX, `School or college names are limited to ${exports.SCHOOL_MAX} characters.`)
        .transform((s) => s || null)
        .nullable()
        .default(null),
})
    .strict();
//# sourceMappingURL=education.js.map