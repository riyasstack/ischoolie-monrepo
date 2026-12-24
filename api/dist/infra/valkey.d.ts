import { Redis } from "ioredis";
import type { Probe } from "./probes";
export declare function createValkey(valkeyUrl: string): Redis;
export declare const valkeyProbe: (valkey: Redis) => Probe;
