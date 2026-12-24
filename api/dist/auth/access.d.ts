/**
 * Who may call a route, checked on the server before every handler (rule 2). Same rules as the
 * old API's dispatcher (assertViewerAllowed), extended with the Phase 3 stages:
 *
 *   @Allow("member")   the default: a member with full access
 *   @Allow("guest")    readable without signing in (the old GUEST_READ_ROUTES). Anyone who isn't
 *                      a full member reads it as a guest: no personal view, no writes.
 *   @Allow("any")      like guest, and also open to under-13 accounts (GET /session: what stage am I at)
 *   @Allow("public")   no session needed or looked at (health, sign-in)
 *
 * The handler receives the request's context with @Ctx(): the workspace, the person (or the
 * guest actor) and their stage. Services derive everything from it, never from input.
 */
import { type CanActivate, type ExecutionContext } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import type { Request } from "express";
import type { SessionInfo } from "./sessions.service";
import { ViewerService, type Profile, type ViewerKind } from "./viewer";
export type AccessLevel = "member" | "guest" | "any" | "public";
export declare const ACCESS = "isc:access";
export declare const Allow: (level: AccessLevel) => import("@nestjs/common", { with: { "resolution-mode": "import" } }).CustomDecorator<string>;
/** The old API's id for "nobody signed in" (GUEST_ACTOR_ID). Matches no row. */
export declare const GUEST_ACTOR_ID = "guest";
export interface Ctx {
    workspace: {
        id: string;
    };
    /** The person acting, or the guest actor for anyone without full access. */
    actor: {
        id: string;
        handle: string;
    };
    /** For row-level security: the person, or null for guests. */
    userId: string | null;
    viewer: ViewerKind;
    member: boolean;
    session: SessionInfo | null;
    profile: Profile | null;
}
export type RequestWithCtx = Request & {
    ctx?: Ctx;
};
export declare class AccessGuard implements CanActivate {
    private readonly reflector;
    private readonly viewers?;
    private readonly workspaceId?;
    constructor(reflector: Reflector, viewers?: ViewerService | undefined, workspaceId?: string | undefined);
    canActivate(context: ExecutionContext): Promise<boolean>;
}
/** The request's context (set by AccessGuard). */
export declare const CurrentCtx: (...dataOrPipes: unknown[]) => ParameterDecorator;
