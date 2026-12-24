import type { ComposePayload, DraftDTO, ScheduledDTO } from "@ischoolie/shared/types";
import type { Scope } from "./scope";
export declare function listDrafts(s: Scope): Promise<DraftDTO[]>;
export declare function saveDraft(s: Scope, id: string | null, payload: ComposePayload): Promise<DraftDTO>;
export declare function deleteDraft(s: Scope, id: string): Promise<{
    deleted: boolean;
}>;
export declare function listScheduled(s: Scope): Promise<ScheduledDTO[]>;
type ScheduleInput = {
    payload: ComposePayload;
    scheduledFor: string;
    timezone: string;
};
export declare function schedulePost(s: Scope, input: ScheduleInput): Promise<ScheduledDTO>;
export declare function updateScheduled(s: Scope, id: string, input: ScheduleInput): Promise<ScheduledDTO>;
export declare function cancelScheduled(s: Scope, id: string): Promise<{
    canceled: boolean;
}>;
export {};
