/**
 * Cookies. The session cookie is HttpOnly (scripts can't read it), Secure (https only; browsers
 * also allow localhost), SameSite=Strict (never sent from another site) and __Host- prefixed
 * (only this exact host, path /, can set or receive it).
 *
 * The sign-in cookie only ties a sign-in in progress to the browser that started it, so another
 * site can't finish a sign-in in your browser. It must be SameSite=Lax: WorkOS sends the browser
 * back to us from another site.
 */
import type { Request, Response } from "express";
export declare const SESSION_COOKIE = "__Host-isc_session";
export declare const SIGN_IN_COOKIE = "__Host-isc_signin";
export declare function readCookie(req: Request, name: string): string | null;
export declare const setSessionCookie: (res: Response, token: string, maxAgeMs: number) => Response<any, Record<string, any>>;
export declare const clearSessionCookie: (res: Response) => Response<any, Record<string, any>>;
export declare const setSignInCookie: (res: Response, state: string, maxAgeMs: number) => Response<any, Record<string, any>>;
export declare const clearSignInCookie: (res: Response) => Response<any, Record<string, any>>;
/** The session token an app sends: Authorization: Bearer <token>. */
export declare function bearerToken(req: Request): string | null;
