import { ApiError } from "../common/api-error";
import type { ListDTO, MomentDTO, TopicDTO, UserListItem } from "@ischoolie/shared/types";
import type { Scope } from "./scope";
export declare function myLists(s: Scope): Promise<{
    pinned: ListDTO[];
    yours: ListDTO[];
    discover: ListDTO[];
}>;
export declare function getList(s: Scope, id: string): Promise<ListDTO>;
type ListInput = {
    name: string;
    description: string;
    isPrivate: boolean;
    bannerMediaId: string | null;
};
export declare function createList(s: Scope, data: ListInput): Promise<ListDTO>;
export declare function updateList(s: Scope, id: string, data: ListInput): Promise<ListDTO>;
export declare function deleteList(s: Scope, id: string): Promise<{
    deleted: boolean;
}>;
export declare function setListMember(s: Scope, id: string, handle: string, on: boolean): Promise<ListDTO>;
export declare function setListSubscription(s: Scope, id: string, on: boolean): Promise<ListDTO>;
export declare function setListPin(s: Scope, id: string, on: boolean): Promise<ListDTO>;
export declare function listPeople(s: Scope, id: string, kind: "members" | "followers"): Promise<UserListItem[]>;
/** Lists a user is a member of (public lists, plus the viewer's own private lists). */
export declare function listsContaining(s: Scope, handle: string): Promise<ListDTO[]>;
/** Lists owned by a user (public ones, or all if it's the viewer). */
export declare function listsOwnedBy(s: Scope, handle: string): Promise<ListDTO[]>;
/** For the membership selector: the viewer's own lists and whether `handle` is in each. */
export declare function membershipFor(s: Scope, handle: string): Promise<{
    list: ListDTO;
    isMember: boolean;
}[]>;
export declare function topics(s: Scope): Promise<{
    followed: TopicDTO[];
    suggested: TopicDTO[];
}>;
export declare function getTopic(s: Scope, slug: string): Promise<TopicDTO>;
export declare function setTopicFollow(s: Scope, slug: string, on: boolean): Promise<TopicDTO>;
export declare function moments(s: Scope): Promise<{
    mine: MomentDTO[];
    discover: MomentDTO[];
}>;
export declare function getMoment(s: Scope, id: string): Promise<{
    moment: MomentDTO;
    items: ({
        post: import("@ischoolie/shared/types").PostDTO;
        unavailable?: undefined;
    } | {
        unavailable: import("@ischoolie/shared/types").UnavailableDTO;
        post?: undefined;
    })[];
    posts: import("@ischoolie/shared/types").PostDTO[];
}>;
type MomentInput = {
    title: string;
    description: string;
    coverMediaId: string | null;
    postIds: string[];
};
export declare function createMoment(s: Scope, data: MomentInput): Promise<{
    moment: MomentDTO;
    items: ({
        post: import("@ischoolie/shared/types").PostDTO;
        unavailable?: undefined;
    } | {
        unavailable: import("@ischoolie/shared/types").UnavailableDTO;
        post?: undefined;
    })[];
    posts: import("@ischoolie/shared/types").PostDTO[];
}>;
export declare function updateMoment(s: Scope, id: string, data: MomentInput): Promise<{
    moment: MomentDTO;
    items: ({
        post: import("@ischoolie/shared/types").PostDTO;
        unavailable?: undefined;
    } | {
        unavailable: import("@ischoolie/shared/types").UnavailableDTO;
        post?: undefined;
    })[];
    posts: import("@ischoolie/shared/types").PostDTO[];
}>;
export declare function publishMoment(s: Scope, id: string, publish: boolean): Promise<{
    moment: MomentDTO;
    items: ({
        post: import("@ischoolie/shared/types").PostDTO;
        unavailable?: undefined;
    } | {
        unavailable: import("@ischoolie/shared/types").UnavailableDTO;
        post?: undefined;
    })[];
    posts: import("@ischoolie/shared/types").PostDTO[];
}>;
export declare function deleteMoment(s: Scope, id: string): Promise<{
    deleted: boolean;
}>;
export { ApiError };
