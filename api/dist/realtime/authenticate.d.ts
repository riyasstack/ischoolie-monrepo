/**
 * Who a live-updates connection belongs to, with the same checks as every request
 * (auth/access.ts): the session token's person.
 */
import type { INestApplication } from "@nestjs/common";
import { ViewerService } from "../auth/viewer";
import type { Authenticate } from "./server";
/** Full members only. Anyone still signing up gets nothing live yet. */
export declare function liveAuthenticator(viewers: ViewerService, workspaceId: string): Authenticate;
/** The check, from the app's own services. */
export declare function authenticatorFor(app: INestApplication, workspaceId: string): Authenticate;
