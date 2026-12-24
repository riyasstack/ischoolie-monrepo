import type { SessionSetup } from "@ischoolie/shared/education";
import type { PreferencesDTO, SessionDTO } from "@ischoolie/shared/types";
import type { Scope } from "./scope";
export declare const DEFAULT_PREFERENCES: PreferencesDTO;
export declare function getPreferences(s: Scope): Promise<PreferencesDTO>;
export declare function updatePreferences(s: Scope, patch: Partial<PreferencesDTO>): Promise<PreferencesDTO>;
/** Members also hear whether they still have the welcome step to do (needsEducation). */
export declare function getSession(s: Scope): Promise<SessionDTO & SessionSetup>;
export declare function badges(s: Scope): Promise<{
    notifications: number;
    messages: number;
    followRequests: number;
}>;
export declare function listMutedWords(s: Scope): Promise<{
    id: string;
    phrase: string;
    inHome: boolean;
    inNotifications: boolean;
    expiresAt: string | null;
    expired: boolean;
}[]>;
export declare function addMutedWord(s: Scope, d: {
    phrase: string;
    inHome: boolean;
    inNotifications: boolean;
    durationHours: number | null;
}): Promise<{
    id: string;
    phrase: string;
    inHome: boolean;
    inNotifications: boolean;
    expiresAt: string | null;
    expired: boolean;
}[]>;
export declare function removeMutedWord(s: Scope, id: string): Promise<{
    id: string;
    phrase: string;
    inHome: boolean;
    inNotifications: boolean;
    expiresAt: string | null;
    expired: boolean;
}[]>;
/** Persists a report and returns a truthful receipt. No automated moderation decision is made, and none is claimed. */
export declare function createReport(s: Scope, d: {
    targetType: "POST" | "USER" | "MESSAGE" | "LIST";
    targetId: string;
    category: string;
    details: string;
}): Promise<{
    id: string;
    status: "received";
    createdAt: string;
}>;
export declare function myReports(s: Scope): Promise<{
    id: string;
    targetType: "POST" | "MESSAGE" | "LIST" | "USER";
    category: string;
    status: string;
    createdAt: string;
}[]>;
