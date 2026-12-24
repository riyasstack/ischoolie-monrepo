"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ZodPipe = void 0;
class ZodPipe {
    schema;
    constructor(schema) {
        this.schema = schema;
    }
    transform(value) {
        // A ZodError becomes the VALIDATION response in common/envelope.ts.
        return this.schema.parse(value);
    }
}
exports.ZodPipe = ZodPipe;
//# sourceMappingURL=zod.pipe.js.map