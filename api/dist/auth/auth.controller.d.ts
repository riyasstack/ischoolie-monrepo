import type { Request, Response } from "express";
import { z } from "zod";
import type { AuthConfig } from "../config/env";
import { RateLimiter } from "./rate-limit";
import { SessionService } from "./sessions.service";
import { type KeyValueStore } from "./store";
import { type WorkosPort } from "./workos";
declare const loginQuery: z.ZodObject<{
    next: z.ZodDefault<z.ZodString>;
    screen: z.ZodOptional<z.ZodEnum<{
        "sign-up": "sign-up";
        "sign-in": "sign-in";
    }>>;
}, z.core.$strict>;
declare const appQuery: z.ZodObject<{
    challenge: z.ZodString;
    state: z.ZodString;
    redirect: z.ZodString;
    screen: z.ZodOptional<z.ZodEnum<{
        "sign-up": "sign-up";
        "sign-in": "sign-in";
    }>>;
    fresh: z.ZodOptional<z.ZodLiteral<"1">>;
}, z.core.$strict>;
declare const callbackQuery: z.ZodObject<{
    code: z.ZodOptional<z.ZodString>;
    state: z.ZodOptional<z.ZodString>;
    error: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
declare const tokenBody: z.ZodObject<{
    code: z.ZodString;
    verifier: z.ZodString;
}, z.core.$strict>;
export declare class AuthController {
    private readonly config;
    private readonly workos;
    private readonly store;
    private readonly limits;
    private readonly sessions;
    private readonly now;
    constructor(config: AuthConfig, workos: WorkosPort, store: KeyValueStore, limits: RateLimiter, sessions: SessionService, now: () => number);
    private ip;
    private start;
    /**
     * Change (or set) the password: WorkOS keeps passwords, so this hands the person to WorkOS's
     * reset page for their own account. That skips the emailed link, so it needs a sign-in in the
     * last 10 minutes; otherwise they sign in again first and come back to Settings. A reset ends
     * every session of the account (WorkOS revokes them; ours follow within 5 minutes).
     */
    password(req: Request, res: Response): Promise<void>;
    /**
     * The same for the app, which can't follow a redirect with its token: the address of WorkOS's
     * page, or null when the person has to sign in again first (GET /v1/auth/app?fresh=1).
     */
    appPassword(req: Request, res: Response): Promise<{
        url: null;
    } | {
        url: string;
    }>;
    /** Web sign-in: off to WorkOS, then back to `next` in the web app. */
    login(req: Request, res: Response, q: z.output<typeof loginQuery>): Promise<void>;
    /** App sign-in: the app's PKCE challenge, its own state, and one of the allowed return addresses. */
    app(req: Request, res: Response, q: z.output<typeof appQuery>): Promise<void>;
    /** WorkOS sends the browser back here. */
    callback(req: Request, res: Response, q: z.output<typeof callbackQuery>): Promise<void>;
    /** The app swaps its one-time code (with the PKCE verifier only it knows) for its session token. */
    appToken(req: Request, res: Response, body: z.output<typeof tokenBody>): Promise<{
        token: string;
    }>;
    /** Signs out this session. Returns WorkOS's sign-out page, which ends the WorkOS session too. */
    logout(req: Request, res: Response): Promise<{
        logoutUrl: string | null;
    }>;
}
export {};
