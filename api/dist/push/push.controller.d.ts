import { type Ctx } from "../auth/access";
import { Runner } from "../social/scope";
import * as P from "./settings";
import { type PushConfig } from "./transport";
export declare class PushRoutes {
    private readonly r;
    private readonly config;
    private readonly now;
    constructor(r: Runner, config: PushConfig, now: () => number);
    get(ctx: Ctx): Promise<import("@ischoolie/shared/push").PushSettingsDTO>;
    register(ctx: Ctx, body: P.PushDeviceInput): Promise<import("@ischoolie/shared/push").PushSettingsDTO>;
    removeThis(ctx: Ctx): Promise<import("@ischoolie/shared/push").PushSettingsDTO>;
    remove(ctx: Ctx, deviceId: string): Promise<import("@ischoolie/shared/push").PushSettingsDTO>;
    update(ctx: Ctx, body: P.PushSettingsPatch): Promise<import("@ischoolie/shared/push").PushSettingsDTO>;
    test(ctx: Ctx): Promise<{
        queued: true;
    }>;
}
