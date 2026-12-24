export type RealtimeEvent = {
    type: "notification";
    ws: string;
    users: string[];
} | {
    type: "message" | "conversation" | "read";
    ws: string;
    users: string[];
    conversationId: string;
} | {
    type: "typing";
    ws: string;
    users: string[];
    conversationId: string;
    from: string;
};
export type RealtimeType = RealtimeEvent["type"];
export declare const REALTIME_TYPES: readonly RealtimeType[];
/** What an app receives: ids only. */
export declare function wirePayload(e: RealtimeEvent): Record<string, string>;
/** Set by the realtime server when it starts; null turns live updates off. */
export declare function setRealtimeSink(fn: ((e: RealtimeEvent) => void) | null): void;
/** Whether live updates are on (the session tells the apps, which then connect). */
export declare const realtimeOn: () => boolean;
export declare function publish(event: RealtimeEvent): Promise<void>;
