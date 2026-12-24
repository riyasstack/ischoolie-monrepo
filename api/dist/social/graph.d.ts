import type { Tx } from "../db/tx";
import type { Ctx } from "../auth/access";
import type { RelationshipDTO, UserDTO } from "@ischoolie/shared/types";
import type { ViewerGraph } from "./policy";
/** Loads the viewer's social graph once per request. */
export declare function loadViewerGraph(db: Tx, ctx: Ctx): Promise<ViewerGraph>;
/** The columns of a user card (the old `userSelect`), for db.query … { columns, with }. */
export declare const userColumns: {
    readonly id: true;
    readonly handle: true;
    readonly displayName: true;
    readonly avatarMediaId: true;
    readonly isProtected: true;
    readonly demoTeamBadge: true;
    readonly suspended: true;
};
export declare const userWith: {
    readonly officialInstitution: {
        readonly columns: {
            readonly slug: true;
            readonly name: true;
            readonly status: true;
        };
    };
};
/** { columns, with } for a user card. */
export declare const userCard: {
    readonly columns: {
        readonly id: true;
        readonly handle: true;
        readonly displayName: true;
        readonly avatarMediaId: true;
        readonly isProtected: true;
        readonly demoTeamBadge: true;
        readonly suspended: true;
    };
    readonly with: {
        readonly officialInstitution: {
            readonly columns: {
                readonly slug: true;
                readonly name: true;
                readonly status: true;
            };
        };
    };
};
export type UserRow = {
    id: string;
    handle: string;
    displayName: string;
    avatarMediaId: string | null;
    isProtected: boolean;
    demoTeamBadge: boolean;
    suspended: boolean;
    officialInstitution: {
        slug: string;
        name: string;
        status: string;
    } | null;
};
/** User cards by id, in one query (the old `findMany({ select: userSelect })`). */
export declare function userRows(db: Tx, ws: string, ids: string[]): Promise<UserRow[]>;
export declare function mediaUrl(id: string | null | undefined, variant?: "thumb"): string | null;
export declare function toUserDTO(u: UserRow): UserDTO;
export declare function relationshipsFor(db: Tx, ctx: Ctx, g: ViewerGraph, ids: string[]): Promise<Map<string, RelationshipDTO>>;
