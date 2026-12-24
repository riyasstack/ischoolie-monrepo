import { type Ctx } from "../auth/access";
import { Runner } from "../social/scope";
import { type EducationInput } from "./education";
export declare class EducationRoutes {
    private readonly r;
    constructor(r: Runner);
    get(ctx: Ctx): Promise<import("@ischoolie/shared/education").EducationDTO>;
    save(ctx: Ctx, body: EducationInput): Promise<import("@ischoolie/shared/education").EducationDTO>;
}
