/**
 * Batch post serialization: every surface turns post ids into PostDTOs here, so counts, viewer
 * state, visibility and reply eligibility are identical everywhere. Ported from
 * web/src/server/services/serialize.ts.
 */
import { type AnyColumn, type SQL } from "drizzle-orm";
import type { Tx } from "../db/tx";
import type { Ctx } from "../auth/access";
import type { MediaDTO, PostDTO, UnavailableDTO } from "@ischoolie/shared/types";
import { type ViewerGraph } from "./policy";
/** `col IN (…)`, or false for an empty list (as Prisma's `in: []`). */
export declare function inIds(col: AnyColumn, ids: readonly string[]): SQL;
/** The first link in a post (for link cards). */
export declare function firstLink(text: string): string | null;
type MediaRow = {
    id: string;
    kind: "IMAGE" | "GIF" | "VIDEO";
    mime: string;
    width: number | null;
    height: number | null;
    alt: string;
    status: "PENDING" | "READY" | "FAILED";
    thumbKey: string | null;
};
export declare function toMediaDTO(m: MediaRow): MediaDTO;
export declare const mediaColumns: {
    readonly id: true;
    readonly kind: true;
    readonly mime: true;
    readonly width: true;
    readonly height: true;
    readonly alt: true;
    readonly status: true;
    readonly thumbKey: true;
};
/** What a PostDTO needs from a post row (the old `postInclude`). */
export declare function postWith(): {
    author: {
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
    media: {
        orderBy: SQL<unknown>[];
        with: {
            media: {
                columns: {
                    readonly id: true;
                    readonly kind: true;
                    readonly mime: true;
                    readonly width: true;
                    readonly height: true;
                    readonly alt: true;
                    readonly status: true;
                    readonly thumbKey: true;
                };
            };
        };
    };
    poll: {
        with: {
            options: {
                orderBy: SQL<unknown>[];
            };
        };
    };
    mentions: {
        columns: {
            userId: true;
        };
        with: {
            user: {
                columns: {
                    handle: true;
                };
            };
        };
    };
    replyTo: {
        columns: {
            id: true;
        };
        with: {
            author: {
                columns: {
                    handle: true;
                };
            };
        };
    };
    hiddenReply: {
        columns: {
            postId: true;
        };
    };
};
export type SerializeMap = Map<string, PostDTO | UnavailableDTO>;
export declare function serializePosts(db: Tx, ctx: Ctx, g: ViewerGraph, ids: string[], opts?: {
    depth?: number;
}): Promise<SerializeMap>;
export declare function isPost(x: PostDTO | UnavailableDTO | undefined | null): x is PostDTO;
/** Serialize and return only visible PostDTOs, in input order. */
export declare function visiblePosts(db: Tx, ctx: Ctx, g: ViewerGraph, ids: string[]): Promise<PostDTO[]>;
export {};
