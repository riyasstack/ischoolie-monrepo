import type { Db } from "./client";
export interface RequestActor {
    /** The workspace of the request (the live network). */
    workspaceId: string;
    /** The signed-in person, or null for a visitor who isn't signed in. */
    userId: string | null;
}
/**
 * Lookups that happen before someone is known or connected, each opening exactly one door:
 * the server sets only the ones the current request needs, after checking them itself.
 */
export interface Lookups {
    /** The WorkOS user id the server has just verified: finds that person's identity row. */
    authSubject?: string;
    /** Hash of the session token the app sent. */
    sessionTokenHash?: string;
    /** Hash of the one-time sign-in code the app is exchanging. */
    sessionCodeHash?: string;
    /** Hash of the guardian invitation code typed: shows that one invitation and its student. */
    guardianCodeHash?: string;
    /** Hash of the consent code an under-18 member gave a guardian: shows that one request. */
    consentCodeHash?: string;
}
export type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];
export declare function withActor<T>(db: Db, actor: RequestActor, work: (tx: Tx) => Promise<T>, lookups?: Lookups): Promise<T>;
