import type { Response } from "express";
import { type Probe } from "../infra/probes";
export type HealthReport = {
    status: "ok" | "error";
    checks: Record<string, "ok" | "error">;
};
/**
 * GET /v1/health: is the API able to reach the database and Valkey? Answers 200 or 503 with
 * "ok"/"error" per dependency, and nothing else: no versions, settings or error details, which
 * stay in the server log.
 */
export declare class HealthController {
    private readonly probes;
    constructor(probes: Probe[]);
    check(res: Response): Promise<HealthReport>;
}
