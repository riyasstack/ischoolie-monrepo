import type { z } from "zod";
import type { PushSettingsDTO, pushDeviceSchema, pushSettingsSchema } from "@ischoolie/shared/push";
import type { Scope } from "../social/scope";
import type { PushConfig } from "./transport";
export type PushDeviceInput = z.output<typeof pushDeviceSchema>;
export type PushSettingsPatch = z.output<typeof pushSettingsSchema>;
export declare function getPushSettings(s: Scope, config: PushConfig, now: number): Promise<PushSettingsDTO>;
/** Turns push on for the phone or browser making this request (or refreshes its token). */
export declare function registerDevice(s: Scope, input: PushDeviceInput, config: PushConfig, now: number): Promise<PushSettingsDTO>;
/** Turns push off for the phone or browser making this request. */
export declare function removeThisDevice(s: Scope, config: PushConfig, now: number): Promise<PushSettingsDTO>;
/** Stops alerts to one of your other phones or browsers. */
export declare function removeDevice(s: Scope, id: string, config: PushConfig, now: number): Promise<PushSettingsDTO>;
export declare function updatePushSettings(s: Scope, patch: PushSettingsPatch, config: PushConfig, now: number): Promise<PushSettingsDTO>;
/** Sends a test alert to this device only (it arrives within a few seconds). */
export declare function sendTestPush(s: Scope, now: number): Promise<{
    queued: true;
}>;
