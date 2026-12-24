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
export type FeedValue = "important" | "future" | "learning";
/** Interests in these categories count as learning (their keywords join the list). */
export declare const LEARNING_CATEGORIES: string[];
export interface FeedClassifier {
    /** The strongest kind of value in a post, or null for a casual post. */
    value(textLower: string, hashtags: readonly string[] | null | undefined): FeedValue | null;
    /** Whether a post announces a real achievement. */
    achievement(textLower: string, hashtags: readonly string[] | null | undefined): boolean;
}
/** `interestKeywords`: keywords of the network's learning interests (see LEARNING_CATEGORIES). */
export declare function feedClassifier(interestKeywords?: readonly string[]): FeedClassifier;
/**
 * The words to look for, from a person's own subjects and goals: each choice, its usual other
 * words, each part of "A and B", and the singular of a plural ("Olympiads" also finds "olympiad").
 */
export declare function personalWords(choices: readonly string[]): string[];
/** Whether a post is about one of these words (from personalWords): whole words and hashtags, as above. */
export declare function personalMatcher(words: readonly string[]): (textLower: string, hashtags: readonly string[] | null | undefined) => boolean;
