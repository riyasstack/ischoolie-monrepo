import type { z } from "zod";
import type { EducationDTO, educationSchema } from "@ischoolie/shared/education";
import type { Scope } from "../social/scope";
export type EducationInput = z.output<typeof educationSchema>;
export declare function getEducation(s: Scope): Promise<EducationDTO>;
export declare function saveEducation(s: Scope, input: EducationInput): Promise<EducationDTO>;
/** Whether this member still has to do the welcome step. */
export declare function needsEducation(s: Scope): Promise<boolean>;
/** The viewer's own subjects and goals, for the Feed (empty for visitors and anyone who skipped them). */
export declare function feedWords(s: Scope): Promise<string[]>;
