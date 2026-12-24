import type { ConversationDTO, MessageDTO } from "@ischoolie/shared/types";
import type { Scope } from "./scope";
/** "…is typing": tells the other active members, nothing is stored. */
export declare function typing(s: Scope, conversationId: string): Promise<{
    ok: boolean;
}>;
export declare function listConversations(s: Scope, box: "inbox" | "requests"): Promise<ConversationDTO[]>;
export declare function conversationDTO(s: Scope, conversationId: string): Promise<ConversationDTO>;
export declare function unreadConversationCount(s: Scope): Promise<number>;
export declare function listMessages(s: Scope, conversationId: string, opts: {
    before?: string | null;
    after?: string | null;
}): Promise<{
    items: MessageDTO[];
    hasMore: boolean;
}>;
export declare function markRead(s: Scope, conversationId: string): Promise<{
    ok: boolean;
}>;
export declare function sendMessage(s: Scope, conversationId: string, input: {
    text: string;
    mediaIds: string[];
    sharedPostId: string | null;
    clientKey: string;
}): Promise<MessageDTO>;
/** Postgres unique violation (possibly wrapped by Drizzle). */
export declare function isUnique(e: unknown): boolean;
/** Start (or reuse) a conversation with one or more recipients. */
export declare function startConversation(s: Scope, handles: string[], name?: string | null): Promise<ConversationDTO>;
export declare function respondToRequest(s: Scope, conversationId: string, action: "accept" | "delete"): Promise<{
    ok: boolean;
}>;
export declare function updateConversation(s: Scope, conversationId: string, patch: {
    name?: string | null;
    muted?: boolean;
    draft?: string;
}): Promise<ConversationDTO>;
export declare function addMembers(s: Scope, conversationId: string, handles: string[]): Promise<ConversationDTO>;
export declare function removeMember(s: Scope, conversationId: string, handle: string): Promise<ConversationDTO>;
/** Group: leave (others are told). Direct: remove from the viewer's inbox only. */
export declare function leaveConversation(s: Scope, conversationId: string): Promise<{
    ok: boolean;
}>;
export declare function hideMessageForMe(s: Scope, messageId: string): Promise<{
    ok: boolean;
}>;
export declare function setReaction(s: Scope, messageId: string, emoji: string | null): Promise<MessageDTO>;
export declare function sharedMedia(s: Scope, conversationId: string): Promise<import("@ischoolie/shared/types").MediaDTO[]>;
export declare function searchRecipients(s: Scope, q: string): Promise<{
    user: import("@ischoolie/shared/types").UserDTO;
    canMessage: boolean;
    reason: string | null;
}[]>;
/** Prisma's `contains` escapes LIKE wildcards; so do we. */
export declare const likeEscape: (s: string) => string;
export declare function assertMember(s: Scope, conversationId: string): Promise<boolean>;
