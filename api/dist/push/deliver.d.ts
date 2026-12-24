import type { Db } from "../db/client";
import type { PushTransport } from "./transport";
export interface PushJobDeps {
    db: Db;
    transport: PushTransport;
    now: () => number;
}
export type PushOutcome = {
    sent: number;
    skipped: string | null;
};
/** Runs one push job. Throws only when every device failed for a reason worth retrying. */
export declare function deliverPush(deps: PushJobDeps, payload: unknown): Promise<PushOutcome>;
/** Forgets phones Expo says can't get pushes any more (the app was uninstalled or reset). */
export declare function checkPhoneReceipts(deps: PushJobDeps, payload: unknown): Promise<{
    removed: number;
}>;
