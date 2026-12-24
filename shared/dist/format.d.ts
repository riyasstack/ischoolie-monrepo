/** Legacy-style formatting helpers (relative timestamps, compact counts, time zones). */
export declare function relativeTime(iso: string, now?: number): string;
export declare function fullTime(iso: string): string;
export declare function absoluteTitle(iso: string): string;
export declare function compactCount(n: number): string;
export declare function joinedDate(iso: string): string;
export declare function pollTimeLeft(endsAt: string, now?: number): string;
export declare function localTimeZone(): string;
/** Converts a wall-clock date+time in `timeZone` to a UTC instant (DST-aware). */
export declare function zonedToUtc(date: string, time: string, timeZone: string): Date;
/** Formats an instant as wall-clock parts in `timeZone`. */
export declare function utcToZoned(iso: string, timeZone: string): {
    date: string;
    time: string;
};
export declare function formatInZone(iso: string, timeZone: string): string;
