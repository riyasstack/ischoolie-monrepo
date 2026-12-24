/**
 * Validates a route's input (body, query or a parameter) with a Zod schema, usually one from
 * shared/ so the app and the API agree on the rules. Failures answer 400 VALIDATION with the
 * first problem as the message and every field path in the details (as the old API), never
 * the submitted values.
 *
 *   @Post() create(@Body(new ZodPipe(createPostSchema)) body: CreatePost) { … }
 */
import type { PipeTransform } from "@nestjs/common";
import type { z } from "zod";
export declare class ZodPipe<S extends z.ZodType> implements PipeTransform<unknown, z.output<S>> {
    private readonly schema;
    constructor(schema: S);
    transform(value: unknown): z.output<S>;
}
