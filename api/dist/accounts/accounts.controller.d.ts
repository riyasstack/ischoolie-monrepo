import type { Request } from "express";
import { z } from "zod";
import { ViewerService } from "../auth/viewer";
import { AccountsService } from "./accounts.service";
import { ConsentService } from "./consent.service";
declare const onboardingBody: z.ZodObject<{
    handle: z.ZodString;
    displayName: z.ZodString;
    birthDate: z.ZodString;
}, z.core.$strict>;
declare const handleQuery: z.ZodObject<{
    handle: z.ZodDefault<z.ZodString>;
}, z.core.$strict>;
declare const ageBody: z.ZodObject<{
    birthDate: z.ZodString;
}, z.core.$strict>;
declare const acceptBody: z.ZodObject<{
    code: z.ZodString;
    relationship: z.ZodEnum<{
        guardian: "guardian";
        parent: "parent";
    }>;
}, z.core.$strict>;
declare const withdrawBody: z.ZodObject<{
    childId: z.ZodString;
}, z.core.$strict>;
export declare class OnboardingController {
    private readonly viewers;
    private readonly accounts;
    constructor(viewers: ViewerService, accounts: AccountsService);
    /** What the onboarding form starts with. */
    get(req: Request): Promise<{
        email: string;
        emailVerified: boolean;
        suggestion: {
            displayName: string;
            handle: string;
        };
    }>;
    handle(req: Request, q: z.output<typeof handleQuery>): Promise<{
        available: boolean;
        reason: string | null;
    }>;
    create(req: Request, body: z.output<typeof onboardingBody>): Promise<{
        handle: string;
    }>;
}
export declare class AccountController {
    private readonly viewers;
    private readonly accounts;
    constructor(viewers: ViewerService, accounts: AccountsService);
    age(req: Request, body: z.output<typeof ageBody>): Promise<{
        recorded: boolean;
    }>;
}
export declare class ConsentController {
    private readonly viewers;
    private readonly consent;
    constructor(viewers: ViewerService, consent: ConsentService);
    overview(req: Request): Promise<{
        asChild: {
            status: "granted" | "withdrawn" | "none";
            pendingCodeExpiresAt: string | null;
        } | null;
        asGuardian: {
            id: string;
            handle: string;
            displayName: string;
            consentActive: boolean;
        }[];
    }>;
    /** A locked member (13-17) makes a code for their parent or guardian. */
    code(req: Request): Promise<{
        code: string;
        expiresAt: string;
    }>;
    /** An adult member enters a child's code. */
    accept(req: Request, body: z.output<typeof acceptBody>): Promise<{
        child: {
            id: string;
            handle: string;
            displayName: string;
        };
    }>;
    withdraw(req: Request, body: z.output<typeof withdrawBody>): Promise<{
        withdrawn: boolean;
    }>;
}
export {};
