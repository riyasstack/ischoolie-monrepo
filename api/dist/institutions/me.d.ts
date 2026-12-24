import type { Scope } from "../social/scope";
export declare function myWorkspaces(s: Scope): Promise<{
    staff: {
        id: string;
        status: "REJECTED" | "ACTIVE" | "REQUESTED" | "INVITED" | "REVOKED" | "SUSPENDED" | "DECLINED" | "LEFT";
        title: string;
        note: string;
        institution: {
            id: string;
            slug: string;
            name: string;
            status: string;
            logoUrl: string | null;
        };
    }[];
    student: {
        status: "WITHDRAWN" | "ACTIVE" | "SUSPENDED";
        institution: {
            id: string;
            slug: string;
            name: string;
            status: string;
            logoUrl: string | null;
        };
    }[];
    claims: {
        id: string;
        status: "APPROVED" | "REJECTED" | "PENDING" | "NEEDS_INFO" | "DUPLICATE" | "CANCELED";
        message: string;
        institution: {
            id: string;
            slug: string;
            name: string;
            status: string;
            logoUrl: string | null;
        };
    }[];
    guardian: {
        id: string;
        status: "REJECTED" | "ACTIVE" | "REQUESTED" | "INVITED" | "PENDING_REVIEW" | "REVOKED";
        student: string | null;
        institution: {
            id: string;
            slug: string;
            name: string;
            status: string;
            logoUrl: string | null;
        };
    }[];
    applications: {
        id: string;
        name: string;
        status: "DRAFT" | "SUBMITTED" | "UNDER_REVIEW" | "MORE_INFO" | "APPROVED" | "REJECTED" | "WITHDRAWN";
        kind: "NEW" | "OWNERSHIP_CLAIM";
    }[];
    platform: "ADMIN" | "REVIEWER" | null;
}>;
