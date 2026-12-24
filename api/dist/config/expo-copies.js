"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.expoCopiesOf = expoCopiesOf;
/**
 * Expo Hosting keeps every upload of the website at an address of its own beside the main one:
 * https://<name>--<upload>.expo.app next to https://<name>.expo.app (aliases look the same). Expo
 * never allows "--" in a project's name (it separates the name from the upload), so only the
 * website's own project can have these addresses.
 *
 * When the website is on Expo, its copies may read from this server like the main address, as a
 * visitor; signing in always happens on the main address. A copy is old code that never gets
 * fixes, so it never holds a session (auth.controller.ts sends its sign-ins to the main address).
 */
function expoCopiesOf(webAppUrl) {
    if (!URL.canParse(webAppUrl))
        return null;
    const u = new URL(webAppUrl);
    const name = /^([a-z0-9]+(?:-[a-z0-9]+)*)\.expo\.app$/.exec(u.hostname)?.[1];
    if (u.protocol !== "https:" || u.port || !name)
        return null;
    return new RegExp(`^https://${name}--[a-z0-9]+(?:-[a-z0-9]+)*\\.expo\\.app$`);
}
//# sourceMappingURL=expo-copies.js.map