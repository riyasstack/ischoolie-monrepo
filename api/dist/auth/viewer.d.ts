import type { Request } from "express";
import { ApiError } from "../common/api-error";
import type { Db } from "../db/client";
import { SessionService, type SessionInfo, type SessionKind } from "./sessions.service";
export type ViewerKind = "guest" | "onboarding" | "needs_age" | "under_minimum_age" | "locked" | "member";
export interface Profile {
    id: string;
    handle: string;
    displayName: string;
    age: number | null;
}
/** The viewer at one stage (distributes over a union of stages). */
export type ViewerAt<K extends ViewerKind> = K extends "guest" ? {
    kind: "guest";
} : K extends "onboarding" ? {
    kind: "onboarding";
    session: SessionInfo;
    token: string;
} : {
    kind: K;
    session: SessionInfo;
    token: string;
    profile: Profile;
};
export type Viewer = ViewerAt<ViewerKind>;
export type SignedIn = Exclude<Viewer, {
    kind: "guest";
}>;
export type WithProfile = Extract<Viewer, {
    profile: Profile;
}>;
/** The session token a request carries, and its kind. */
export declare function presentedToken(req: Request): {
    token: string;
    kind: SessionKind;
} | null;
export declare const suspendedError: () => ApiError;
export declare class ViewerService {
    private readonly db;
    private readonly workspaceId;
    private readonly now;
    private readonly sessions;
    constructor(db: Db, workspaceId: string, now: () => number, sessions: SessionService);
    resolve(req: Request): Promise<Viewer>;
    /** Anyone signed in (any stage). */
    signedIn(req: Request): Promise<SignedIn>;
    /** Signed in at exactly one of these stages. */
    require<K extends ViewerKind>(req: Request, ...kinds: K[]): Promise<ViewerAt<K>>;
    /** Full access. */
    member(req: Request): Promise<ViewerAt<"member">>;
}
