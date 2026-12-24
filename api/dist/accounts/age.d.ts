/**
 * Age rules (decisions 1 and 4): the minimum age is 13; members under 18 stay locked until a
 * parent or guardian consents. Dates of birth are calendar dates ("2010-05-31"), compared in UTC.
 */
export declare const MINIMUM_AGE = 13;
export declare const ADULT_AGE = 18;
/** The wording of the consent a guardian gives. Change it and ask again when the text changes. */
export declare const CONSENT_VERSION = "2026-12";
/** A real calendar date in YYYY-MM-DD form, or null. */
export declare function parseBirthDate(text: string): {
    y: number;
    m: number;
    d: number;
} | null;
/** Whole years between a date of birth and a moment. */
export declare function ageOn(birthDate: string, nowMs: number): number;
/** Why a typed date of birth can't be right, or null when it's plausible. */
export declare function birthDateProblem(text: string, nowMs: number): string | null;
