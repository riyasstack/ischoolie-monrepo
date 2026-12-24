import type { Request } from "express";
export declare function clientIp(req: Request, trustCloudflare: boolean, header?: string | null): string;
