import type { ProfileDTO, UserListItem } from "@ischoolie/shared/types";
import type { Scope } from "./scope";
export declare function getProfile(s: Scope, handle: string): Promise<ProfileDTO>;
export declare function follow(s: Scope, handle: string): Promise<ProfileDTO>;
export declare function unfollow(s: Scope, handle: string): Promise<ProfileDTO>;
export declare function setProfileNotify(s: Scope, handle: string, on: boolean): Promise<ProfileDTO>;
export declare function listFollowRequests(s: Scope): Promise<{
    incoming: {
        id: string;
        createdAt: string;
        user: import("@ischoolie/shared/types").UserDTO;
        bio: string;
        relationship: import("@ischoolie/shared/types").RelationshipDTO;
        isSelf: boolean;
    }[];
    outgoing: {
        id: string;
        createdAt: string;
        user: import("@ischoolie/shared/types").UserDTO;
        bio: string;
        relationship: import("@ischoolie/shared/types").RelationshipDTO;
        isSelf: boolean;
    }[];
}>;
export declare function respondToFollowRequest(s: Scope, handle: string, accept: boolean): Promise<{
    accepted: boolean;
}>;
export declare function setBlock(s: Scope, handle: string, on: boolean): Promise<ProfileDTO>;
export declare function setMute(s: Scope, handle: string, on: boolean): Promise<ProfileDTO>;
export declare function connections(s: Scope, handle: string, kind: "followers" | "following", opts: {
    cursor?: string | null;
    q?: string;
}): Promise<{
    items: UserListItem[];
    nextCursor: string | null;
}>;
/**
 * Suggestions ("Who to follow"): accounts followed by people you follow, ranked by how many of
 * them follow it, then those with a bio; excludes you, accounts you follow or requested, blocked
 * either way, muted and suspended.
 */
export declare function suggestions(s: Scope, limit?: number): Promise<UserListItem[]>;
export declare function blockedAccounts(s: Scope): Promise<{
    user: import("@ischoolie/shared/types").UserDTO;
    bio: string;
    relationship: import("@ischoolie/shared/types").RelationshipDTO;
    isSelf: boolean;
}[]>;
export declare function mutedAccounts(s: Scope): Promise<{
    user: import("@ischoolie/shared/types").UserDTO;
    bio: string;
    relationship: import("@ischoolie/shared/types").RelationshipDTO;
    isSelf: boolean;
}[]>;
export declare function updateProfile(s: Scope, data: {
    displayName: string;
    bio: string;
    location: string;
    website: string;
    avatarMediaId: string | null;
    bannerMediaId: string | null;
}): Promise<ProfileDTO>;
export declare function updateAccount(s: Scope, data: {
    isProtected?: boolean;
    dmPolicy?: "EVERYONE" | "FOLLOWING";
    handle?: string;
}): Promise<{
    handle: string;
    isProtected: boolean;
    dmPolicy: "EVERYONE" | "FOLLOWING";
}>;
export declare function mentionSuggestions(s: Scope, q: string): Promise<import("@ischoolie/shared/types").UserDTO[]>;
