/**
 * The welcome step (docs/WELCOME.md): who someone is in education, asked once when they join, on
 * the website and in the app. Only "I am a…" is required; the rest can be skipped. Private: only
 * they can see it, and the Feed uses their subjects and goals only to put matching posts higher
 * for them. The new API only, so this file has no copy in web/src/shared
 * (scripts/check-shared-copy.mjs).
 */
import { z } from "zod";
export declare const EDUCATION_ROLES: readonly ["student", "teacher", "parent", "staff", "other"];
export type EducationRole = (typeof EDUCATION_ROLES)[number];
export declare const ROLE_LABELS: Record<EducationRole, string>;
/** Class or year: school classes, then college years. Stored as these keys. */
export declare const CLASS_YEARS: readonly ["class-1-5", "class-6", "class-7", "class-8", "class-9", "class-10", "class-11", "class-12", "college-1", "college-2", "college-3", "college-4", "postgraduate", "other"];
export type ClassYear = (typeof CLASS_YEARS)[number];
export declare const CLASS_YEAR_LABELS: Record<ClassYear, string>;
/** Ready-made choices; people can add their own too. */
export declare const SUBJECT_SUGGESTIONS: string[];
export declare const GOAL_SUGGESTIONS: string[];
/** Up to this many subjects, and as many goals. */
export declare const EDUCATION_LIST_MAX = 12;
export declare const EDUCATION_ITEM_MAX = 40;
export declare const SCHOOL_MAX = 120;
/** PUT /v1/me/education. */
export declare const educationSchema: z.ZodObject<{
    role: z.ZodEnum<{
        student: "student";
        teacher: "teacher";
        parent: "parent";
        staff: "staff";
        other: "other";
    }>;
    classYear: z.ZodDefault<z.ZodNullable<z.ZodEnum<{
        other: "other";
        "class-1-5": "class-1-5";
        "class-6": "class-6";
        "class-7": "class-7";
        "class-8": "class-8";
        "class-9": "class-9";
        "class-10": "class-10";
        "class-11": "class-11";
        "class-12": "class-12";
        "college-1": "college-1";
        "college-2": "college-2";
        "college-3": "college-3";
        "college-4": "college-4";
        postgraduate: "postgraduate";
    }>>>;
    subjects: z.ZodDefault<z.ZodPipe<z.ZodArray<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>>, z.ZodTransform<string[], string[]>>>;
    goals: z.ZodDefault<z.ZodPipe<z.ZodArray<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>>, z.ZodTransform<string[], string[]>>>;
    school: z.ZodDefault<z.ZodNullable<z.ZodPipe<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>, z.ZodTransform<string | null, string>>>>;
}, z.core.$strict>;
/** GET and PUT /v1/me/education: your answers. `role` is null until you've given them. */
export interface EducationDTO {
    role: EducationRole | null;
    classYear: ClassYear | null;
    subjects: string[];
    goals: string[];
    school: string | null;
}
/** What GET /v1/session adds for members (the new API only). */
export interface SessionSetup {
    /** True until they've done the welcome step (said who they are in education). */
    needsEducation?: boolean;
}
