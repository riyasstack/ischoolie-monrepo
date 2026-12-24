import type { TimelinePage } from "@ischoolie/shared/types";
import type { Scope } from "./scope";
export declare function feedTimeline(s: Scope, cursorStr?: string | null): Promise<TimelinePage>;
