/** Runs `fn` once the surrounding transaction has committed (now, outside one). Never throws. */
export declare function afterCommit(fn: () => void): void;
/** Runs `work`, then everything it queued with afterCommit, only if `work` succeeded. */
export declare function collectAfterCommit<T>(work: () => Promise<T>): Promise<T>;
