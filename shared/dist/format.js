"use strict";
/** Legacy-style formatting helpers (relative timestamps, compact counts, time zones). */
Object.defineProperty(exports, "__esModule", { value: true });
exports.relativeTime = relativeTime;
exports.fullTime = fullTime;
exports.absoluteTitle = absoluteTitle;
exports.compactCount = compactCount;
exports.joinedDate = joinedDate;
exports.pollTimeLeft = pollTimeLeft;
exports.localTimeZone = localTimeZone;
exports.zonedToUtc = zonedToUtc;
exports.utcToZoned = utcToZoned;
exports.formatInZone = formatInZone;
function relativeTime(iso, now = Date.now()) {
    const t = new Date(iso).getTime();
    const s = Math.max(0, Math.floor((now - t) / 1000));
    if (s < 60)
        return `${Math.max(1, s)}s`;
    const m = Math.floor(s / 60);
    if (m < 60)
        return `${m}m`;
    const h = Math.floor(m / 60);
    if (h < 24)
        return `${h}h`;
    const d = new Date(t);
    const sameYear = d.getFullYear() === new Date(now).getFullYear();
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric", ...(sameYear ? {} : { year: "numeric" }) });
}
function fullTime(iso) {
    const d = new Date(iso);
    const time = d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
    const date = d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
    return `${time} · ${date}`;
}
function absoluteTitle(iso) {
    return new Date(iso).toLocaleString("en-US", { dateStyle: "full", timeStyle: "short" });
}
function compactCount(n) {
    if (n < 1000)
        return String(n);
    if (n < 10_000)
        return `${(n / 1000).toFixed(1).replace(/\.0$/, "")}K`;
    if (n < 1_000_000)
        return `${Math.floor(n / 1000)}K`;
    return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
}
function joinedDate(iso) {
    return new Date(iso).toLocaleDateString("en-US", { month: "long", year: "numeric" });
}
function pollTimeLeft(endsAt, now = Date.now()) {
    const ms = new Date(endsAt).getTime() - now;
    if (ms <= 0)
        return "Final results";
    const m = Math.ceil(ms / 60000);
    if (m < 60)
        return `${m} minute${m === 1 ? "" : "s"} left`;
    const h = Math.floor(m / 60);
    if (h < 24)
        return `${h} hour${h === 1 ? "" : "s"} left`;
    const d = Math.floor(h / 24);
    return `${d} day${d === 1 ? "" : "s"} left`;
}
function localTimeZone() {
    try {
        return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
    }
    catch {
        return "UTC";
    }
}
/** Offset (minutes) of `timeZone` from UTC at the given instant. */
function tzOffsetMinutes(timeZone, at) {
    const parts = new Intl.DateTimeFormat("en-US", {
        timeZone,
        hourCycle: "h23",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
    }).formatToParts(at);
    const v = (t) => Number(parts.find((p) => p.type === t)?.value);
    const asUTC = Date.UTC(v("year"), v("month") - 1, v("day"), v("hour"), v("minute"), v("second"));
    return Math.round((asUTC - at.getTime()) / 60000);
}
/** Converts a wall-clock date+time in `timeZone` to a UTC instant (DST-aware). */
function zonedToUtc(date, time, timeZone) {
    const [y, mo, d] = date.split("-").map(Number);
    const [h, mi] = time.split(":").map(Number);
    const guess = Date.UTC(y, mo - 1, d, h, mi);
    let offset = tzOffsetMinutes(timeZone, new Date(guess));
    let utc = guess - offset * 60000;
    // Re-evaluate once around DST transitions.
    offset = tzOffsetMinutes(timeZone, new Date(utc));
    utc = guess - offset * 60000;
    return new Date(utc);
}
/** Formats an instant as wall-clock parts in `timeZone`. */
function utcToZoned(iso, timeZone) {
    const parts = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date(iso));
    const v = (t) => parts.find((p) => p.type === t)?.value ?? "00";
    return { date: `${v("year")}-${v("month")}-${v("day")}`, time: `${v("hour")}:${v("minute")}` };
}
function formatInZone(iso, timeZone) {
    return new Date(iso).toLocaleString("en-US", { timeZone, weekday: "short", month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit", timeZoneName: "short" });
}
//# sourceMappingURL=format.js.map