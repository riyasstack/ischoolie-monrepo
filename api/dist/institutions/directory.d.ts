import type { Scope } from "../social/scope";
import type { InstitutionTypeKey } from "@ischoolie/shared/institutions";
export declare function listInstitutions(s: Scope, f: {
    q: string;
    type?: InstitutionTypeKey;
    city: string;
    state: string;
    program: string;
    cursor?: string;
}): Promise<{
    items: {
        id: string;
        slug: string;
        name: string;
        type: "SCHOOL" | "COLLEGE" | "UNIVERSITY" | "COACHING" | "TRAINING" | "OTHER";
        city: string;
        state: string;
        country: string;
        description: string;
        website: string | null;
        logoUrl: string | null;
        verified: boolean;
    }[];
    nextCursor: string | null;
}>;
export declare function publicInstitution(s: Scope, slug: string): Promise<{
    coverUrl: string | null;
    email: string | null;
    phone: string | null;
    programs: string[];
    officialHandle: string | null;
    announcements: {
        id: string;
        audience: "PUBLIC" | "STAFF" | "MEMBERS" | "CLASS";
        classId: string | null;
        className: string | null;
        title: string;
        body: string;
        author: string;
        createdAt: string;
    }[];
    verifiedAt: string;
    acceptsStaffRequests: boolean;
    acceptsEnrollmentClaims: boolean;
    viewer: {
        membership: string | null;
        student: boolean;
        claim: "APPROVED" | "REJECTED" | "PENDING" | "NEEDS_INFO" | "DUPLICATE" | "CANCELED" | null;
    };
    id: string;
    slug: string;
    name: string;
    type: "SCHOOL" | "COLLEGE" | "UNIVERSITY" | "COACHING" | "TRAINING" | "OTHER";
    city: string;
    state: string;
    country: string;
    description: string;
    website: string | null;
    logoUrl: string | null;
    verified: boolean;
}>;
