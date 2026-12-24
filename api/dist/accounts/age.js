"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CONSENT_VERSION = exports.ADULT_AGE = exports.MINIMUM_AGE = void 0;
exports.parseBirthDate = parseBirthDate;
exports.ageOn = ageOn;
exports.birthDateProblem = birthDateProblem;
/**
 * Age rules (decisions 1 and 4): the minimum age is 13; members under 18 stay locked until a
 * parent or guardian consents. Dates of birth are calendar dates ("2010-05-31"), compared in UTC.
 */
exports.MINIMUM_AGE = 13;
exports.ADULT_AGE = 18;
/** The wording of the consent a guardian gives. Change it and ask again when the text changes. */
exports.CONSENT_VERSION = "2026-12";
const DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
/** A real calendar date in YYYY-MM-DD form, or null. */
function parseBirthDate(text) {
    const match = DATE.exec(text);
    if (!match)
        return null;
    const [y, m, d] = [Number(match[1]), Number(match[2]), Number(match[3])];
    const t = new Date(Date.UTC(y, m - 1, d));
    if (t.getUTCFullYear() !== y || t.getUTCMonth() !== m - 1 || t.getUTCDate() !== d)
        return null;
    return { y, m, d };
}
/** Whole years between a date of birth and a moment. */
function ageOn(birthDate, nowMs) {
    const b = parseBirthDate(birthDate);
    if (!b)
        throw new Error("not a date of birth");
    const now = new Date(nowMs);
    const [y, m, d] = [now.getUTCFullYear(), now.getUTCMonth() + 1, now.getUTCDate()];
    return y - b.y - (m < b.m || (m === b.m && d < b.d) ? 1 : 0);
}
/** Why a typed date of birth can't be right, or null when it's plausible. */
function birthDateProblem(text, nowMs) {
    const b = parseBirthDate(text);
    if (!b)
        return "Enter your date of birth as a real date.";
    if (Date.UTC(b.y, b.m - 1, b.d) > nowMs)
        return "Your date of birth can't be in the future.";
    if (ageOn(text, nowMs) > 120)
        return "Check the year of your date of birth.";
    return null;
}
//# sourceMappingURL=age.js.map