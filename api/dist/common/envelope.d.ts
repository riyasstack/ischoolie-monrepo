/**
 * The response format, identical to the old API's (web/src/server/api/http.ts):
 *
 *   success  200 { "data": … }                      Cache-Control: private, no-store
 *   failure  4xx/5xx { "error": { code, message, details, requestId } }
 *
 * Every response carries X-Request-Id; failures with a wait time carry Retry-After. Unexpected
 * errors are logged with the request id and answered with a plain INTERNAL error.
 */
import { type ArgumentsHost, type CallHandler, type ExceptionFilter, type ExecutionContext, type NestInterceptor } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import type { NextFunction, Request, Response } from "express";
import { type Observable } from "rxjs";
/** Routes that answer in their own format (the health check, redirects). */
export declare const RAW = "isc:raw";
export declare const Raw: () => import("@nestjs/common", { with: { "resolution-mode": "import" } }).CustomDecorator<string>;
/** Gives every request an id (logs and responses). */
export declare function requestId(req: Request, res: Response, next: NextFunction): void;
export declare class EnvelopeInterceptor implements NestInterceptor {
    private readonly reflector;
    constructor(reflector: Reflector);
    intercept(context: ExecutionContext, next: CallHandler): Observable<unknown>;
}
export declare class ErrorFilter implements ExceptionFilter {
    private readonly log;
    catch(exception: unknown, host: ArgumentsHost): void;
}
