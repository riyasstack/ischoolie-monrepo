/**
 * Builds the HTTP application with the protections every route gets:
 * - Helmet security headers (a JSON API: nothing may be framed, run or loaded from its responses)
 * - CORS only for the origins listed in CORS_ORIGINS, with credentials (cookies, from Phase 3), and
 *   for Expo Hosting's copies of the web app (config/expo-copies.ts), which stay visitors
 * - cross-origin protection for state-changing requests (Fetch Metadata / Origin check)
 * - JSON bodies only, at most 100 KB
 * - every route under /v1
 */
import "reflect-metadata";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { type AppDeps } from "./app.module";
import type { Env } from "./config/env";
export declare const BODY_LIMIT = "100kb";
export type AppConfig = Pick<Env, "nodeEnv" | "corsOrigins"> & Partial<Pick<Env, "corsCopies">>;
export declare function createApp(config: AppConfig, deps: AppDeps): Promise<NestExpressApplication>;
