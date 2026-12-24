"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.liveAuthenticator = liveAuthenticator;
exports.authenticatorFor = authenticatorFor;
const api_error_1 = require("../common/api-error");
const viewer_1 = require("../auth/viewer");
/** Full members only. Anyone still signing up gets nothing live yet. */
function liveAuthenticator(viewers, workspaceId) {
    return async (req) => {
        const v = await viewers.resolve(req);
        if (v.kind !== "member")
            throw new api_error_1.ApiError("FORBIDDEN", "Live updates are for members.");
        return { ws: workspaceId, userId: v.profile.id };
    };
}
/** The check, from the app's own services. */
function authenticatorFor(app, workspaceId) {
    return liveAuthenticator(app.get(viewer_1.ViewerService), workspaceId);
}
//# sourceMappingURL=authenticate.js.map