/**
 * Sending: phones through Expo's push service (which hands Android pushes to Google's FCM), browsers
 * straight to their push service. Nothing here touches the database; deliver.ts decides what to
 * send and to which devices. Tests swap this for a fake.
 */
import { type VapidKeys } from "./web-push";
export interface PhoneMessage {
    to: string;
    title: string;
    body: string;
    data: Record<string, string>;
    channelId: string;
    priority: "default" | "high";
    ttl: number;
}
/** Expo's answer for one message: accepted (with an id to check later) or refused. */
export type PhoneTicket = {
    status: "ok";
    id: string;
} | {
    status: "error";
    error: string;
};
export type BrowserResult = "ok" | "gone" | "retry" | "failed";
export interface PushTransport {
    /** Sends to phones; one ticket per message, in order. Throws when Expo can't be reached (try again later). */
    phones(messages: PhoneMessage[]): Promise<PhoneTicket[]>;
    /** What finally happened to earlier phone messages (Expo keeps this for a day). Missing ids: not known yet. */
    phoneReceipts(ids: string[]): Promise<Record<string, {
        status: "ok";
    } | {
        status: "error";
        error: string;
    }>>;
    /** Sends one encrypted message to one browser. "gone": the browser unsubscribed; forget it. */
    browser(target: {
        endpoint: string;
        p256dh: string;
        auth: string;
    }, payload: object, options: {
        ttl: number;
        urgency: "normal" | "high";
        topic: string;
    }): Promise<BrowserResult>;
}
export interface WebPushConfig {
    keys: VapidKeys;
    /** How push services can reach us: our website's address. */
    subject: string;
}
export interface PushConfig {
    /** Browser push; null until the server has keys (WEB_PUSH_PUBLIC_KEY, WEB_PUSH_PRIVATE_KEY). */
    webPush: WebPushConfig | null;
    /** Optional: an Expo access token, when Expo's "enhanced security" for push is turned on. */
    expoAccessToken: string | null;
}
export declare const PUSH_CONFIG: unique symbol;
export declare class HttpPushTransport implements PushTransport {
    private readonly config;
    private readonly now;
    constructor(config: PushConfig, now?: () => number);
    private expoHeaders;
    phones(messages: PhoneMessage[]): Promise<PhoneTicket[]>;
    phoneReceipts(ids: string[]): Promise<Record<string, {
        status: "ok";
    } | {
        status: "error";
        error: string;
    }>>;
    browser(target: {
        endpoint: string;
        p256dh: string;
        auth: string;
    }, payload: object, options: {
        ttl: number;
        urgency: "normal" | "high";
        topic: string;
    }): Promise<BrowserResult>;
}
