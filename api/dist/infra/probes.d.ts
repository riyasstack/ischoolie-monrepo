/**
 * Health probes: one small check per dependency the API can't work without. Kept as plain
 * functions so tests can pass in fakes and the health endpoint never needs to know about
 * PostgreSQL or Valkey clients.
 */
export interface Probe {
    /** Shown in the health response, e.g. "database". */
    readonly name: string;
    /** Resolves when the dependency answers; rejects otherwise. */
    check(): Promise<void>;
}
export declare const PROBES: unique symbol;
/** Rejects if the probe takes longer than `ms`. */
export declare function withTimeout<T>(work: Promise<T>, ms: number): Promise<T>;
