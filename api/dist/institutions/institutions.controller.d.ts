import type { Response } from "express";
import { z } from "zod";
import * as L from "@ischoolie/shared/institutions";
import { type Ctx } from "../auth/access";
import { Runner } from "../social/scope";
import { type FileStorage } from "../social/storage";
type Files = {
    file?: Express.Multer.File[];
};
declare const directoryQ: z.ZodObject<{
    q: z.ZodDefault<z.ZodString>;
    type: z.ZodOptional<z.ZodEnum<{
        SCHOOL: "SCHOOL";
        COLLEGE: "COLLEGE";
        UNIVERSITY: "UNIVERSITY";
        COACHING: "COACHING";
        TRAINING: "TRAINING";
        OTHER: "OTHER";
    }>>;
    city: z.ZodDefault<z.ZodString>;
    state: z.ZodDefault<z.ZodString>;
    program: z.ZodDefault<z.ZodString>;
    cursor: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
declare const queueQ: z.ZodObject<{
    queue: z.ZodDefault<z.ZodEnum<{
        pending: "pending";
        rejected: "rejected";
        review: "review";
        info: "info";
        approved: "approved";
        disputes: "disputes";
    }>>;
}, z.core.$strip>;
declare const platformStatusQ: z.ZodObject<{
    status: z.ZodOptional<z.ZodEnum<{
        REVOKED: "REVOKED";
        VERIFIED: "VERIFIED";
        SUSPENDED: "SUSPENDED";
    }>>;
}, z.core.$strip>;
declare const statusBody: z.ZodObject<{
    note: z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>;
    action: z.ZodEnum<{
        suspend: "suspend";
        reinstate: "reinstate";
        revoke: "revoke";
    }>;
}, z.core.$strip>;
declare const studentsQ: z.ZodObject<{
    q: z.ZodDefault<z.ZodString>;
    class: z.ZodOptional<z.ZodString>;
    cursor: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
declare const enrollmentQ: z.ZodObject<{
    class: z.ZodOptional<z.ZodString>;
    closed: z.ZodOptional<z.ZodEnum<{
        1: "1";
    }>>;
}, z.core.$strip>;
export declare class InstitutionRoutes {
    private readonly r;
    private readonly storage;
    constructor(r: Runner, storage: FileStorage);
    list(ctx: Ctx, q: z.output<typeof directoryQ>): Promise<{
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
    publicPage(ctx: Ctx, sl: string): Promise<{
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
    requestMembership(ctx: Ctx, sl: string, body: z.output<typeof L.membershipRequestSchema>): Promise<{
        status: string;
    }>;
    enrollmentOptions(ctx: Ctx, sl: string): Promise<{
        name: string;
        classes: {
            id: string;
            label: string;
        }[];
    }>;
    createClaim(ctx: Ctx, sl: string, body: z.output<typeof L.enrollmentClaimSchema>): Promise<{
        status: string;
    }>;
    workspaces(ctx: Ctx): Promise<{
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
    respondMembership(ctx: Ctx, mid: string, body: {
        action: "accept" | "decline" | "cancel" | "leave";
    }): Promise<{
        status: "ACTIVE" | "DECLINED" | "LEFT";
    }>;
    updateMyClaim(ctx: Ctx, cid: string, body: {
        action: "answer" | "cancel";
        note: string;
    }): Promise<{
        ok: boolean;
    }>;
    studentWorkspace(ctx: Ctx, iid: string): Promise<{
        institution: {
            id: string;
            slug: string;
            name: string;
        };
        student: {
            fullName: string;
            admissionNo: string;
            rollNumber: string;
        };
        class: {
            id: string;
            label: string;
            year: string;
            program: string | null;
            teachers: {
                kind: "CLASS_TEACHER" | "SUBJECT_TEACHER";
                name: string;
                subject: string | null;
            }[];
        } | null;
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
        resources: {
            id: string;
            title: string;
            description: string;
            url: string | null;
            subject: string | null;
            file: {
                id: string;
                name: string;
                bytes: number;
            };
            createdAt: string;
        }[];
        guardians: {
            id: string;
            name: string;
            relationship: string;
            status: "REJECTED" | "ACTIVE" | "REQUESTED" | "INVITED" | "PENDING_REVIEW" | "REVOKED";
            consented: boolean;
        }[];
    }>;
    requestGuardian(ctx: Ctx, iid: string, body: z.output<typeof L.guardianDetailsSchema>): Promise<{
        ok: boolean;
    }>;
    studentConsent(ctx: Ctx, iid: string, link: string, body: {
        consent: boolean;
    }): Promise<{
        ok: boolean;
    }>;
    acceptGuardian(ctx: Ctx, body: z.output<typeof L.acceptGuardianSchema>): Promise<{
        id: string;
        status: string;
    }>;
    guardianWorkspace(ctx: Ctx, link: string): Promise<{
        id: string;
        student: {
            fullName: string;
        };
        relationship: string;
        institution: {
            slug: string;
            name: string;
        };
        class: {
            label: string;
            year: string;
            teachers: {
                kind: "CLASS_TEACHER" | "SUBJECT_TEACHER";
                name: string;
                subject: string | null;
            }[];
        } | null;
        announcements: {
            id: string;
            audience: "PUBLIC" | "STAFF" | "MEMBERS" | "CLASS";
            classId: string | null;
            className: string | null;
            title: string;
            body: string;
            author: string;
            createdAt: string;
        }[] | null;
        resources: {
            id: string;
            title: string;
            description: string;
            url: string | null;
            subject: string | null;
            file: {
                id: string;
                name: string;
                bytes: number;
            };
            createdAt: string;
        }[] | null;
        scopes: string[];
    }>;
    leaveGuardian(ctx: Ctx, link: string): Promise<{
        ok: boolean;
    }>;
    guardianFile(ctx: Ctx, link: string, files?: Files): Promise<{
        ok: boolean;
    }>;
    privateFile(ctx: Ctx, fid: string, res: Response): Promise<void>;
    createApplication(ctx: Ctx, body: {
        institutionSlug?: string;
    }): Promise<{
        id: string;
    }>;
    getApplication(ctx: Ctx, aid: string): Promise<{
        acknowledgedAt: string | null;
        submittedAt: string | null;
        decidedAt: string | null;
        createdAt: string;
        updatedAt: string;
        logoMediaId: string | null;
        logoUrl: string | null;
        institution: {
            id: string;
            name: string;
            status: "REVOKED" | "VERIFIED" | "SUSPENDED";
            slug: string;
        } | null;
        files: {
            id: string;
            name: string;
            kind: string;
            bytes: number;
        }[];
        events: {
            action: string;
            note: string;
            internal: boolean;
            createdAt: string;
            by: string | null;
        }[];
        editable: boolean;
        review: {
            role: "ADMIN" | "REVIEWER";
            assignedToMe: boolean;
            reviewer: string | null;
            duplicates: {
                institutions: {
                    slug: string;
                    name: string;
                    city: string;
                    website: string;
                }[];
                applications: {
                    id: string;
                    name: string;
                    city: string;
                }[];
            };
        } | null;
        id: string;
        type: "SCHOOL" | "COLLEGE" | "UNIVERSITY" | "COACHING" | "TRAINING" | "OTHER";
        name: string;
        status: "DRAFT" | "SUBMITTED" | "UNDER_REVIEW" | "MORE_INFO" | "APPROVED" | "REJECTED" | "WITHDRAWN";
        workspaceId: string;
        kind: "NEW" | "OWNERSHIP_CLAIM";
        website: string;
        description: string;
        legalName: string;
        city: string;
        state: string;
        country: string;
        applicantId: string;
        officialEmail: string;
        officialPhone: string;
        address: string;
        repName: string;
        repPosition: string;
        repEmail: string;
        repPhone: string;
        repAuthority: string;
        reviewMessage: string;
        institutionId: string | null;
        applicant: {
            handle: string;
            displayName: string;
        };
    }>;
    updateApplication(ctx: Ctx, aid: string, body: z.output<typeof L.applicationDraftSchema>): Promise<{
        acknowledgedAt: string | null;
        submittedAt: string | null;
        decidedAt: string | null;
        createdAt: string;
        updatedAt: string;
        logoMediaId: string | null;
        logoUrl: string | null;
        institution: {
            id: string;
            name: string;
            status: "REVOKED" | "VERIFIED" | "SUSPENDED";
            slug: string;
        } | null;
        files: {
            id: string;
            name: string;
            kind: string;
            bytes: number;
        }[];
        events: {
            action: string;
            note: string;
            internal: boolean;
            createdAt: string;
            by: string | null;
        }[];
        editable: boolean;
        review: {
            role: "ADMIN" | "REVIEWER";
            assignedToMe: boolean;
            reviewer: string | null;
            duplicates: {
                institutions: {
                    slug: string;
                    name: string;
                    city: string;
                    website: string;
                }[];
                applications: {
                    id: string;
                    name: string;
                    city: string;
                }[];
            };
        } | null;
        id: string;
        type: "SCHOOL" | "COLLEGE" | "UNIVERSITY" | "COACHING" | "TRAINING" | "OTHER";
        name: string;
        status: "DRAFT" | "SUBMITTED" | "UNDER_REVIEW" | "MORE_INFO" | "APPROVED" | "REJECTED" | "WITHDRAWN";
        workspaceId: string;
        kind: "NEW" | "OWNERSHIP_CLAIM";
        website: string;
        description: string;
        legalName: string;
        city: string;
        state: string;
        country: string;
        applicantId: string;
        officialEmail: string;
        officialPhone: string;
        address: string;
        repName: string;
        repPosition: string;
        repEmail: string;
        repPhone: string;
        repAuthority: string;
        reviewMessage: string;
        institutionId: string | null;
        applicant: {
            handle: string;
            displayName: string;
        };
    }>;
    submit(ctx: Ctx, aid: string, body: z.output<typeof L.submitSchema>): Promise<{
        acknowledgedAt: string | null;
        submittedAt: string | null;
        decidedAt: string | null;
        createdAt: string;
        updatedAt: string;
        logoMediaId: string | null;
        logoUrl: string | null;
        institution: {
            id: string;
            name: string;
            status: "REVOKED" | "VERIFIED" | "SUSPENDED";
            slug: string;
        } | null;
        files: {
            id: string;
            name: string;
            kind: string;
            bytes: number;
        }[];
        events: {
            action: string;
            note: string;
            internal: boolean;
            createdAt: string;
            by: string | null;
        }[];
        editable: boolean;
        review: {
            role: "ADMIN" | "REVIEWER";
            assignedToMe: boolean;
            reviewer: string | null;
            duplicates: {
                institutions: {
                    slug: string;
                    name: string;
                    city: string;
                    website: string;
                }[];
                applications: {
                    id: string;
                    name: string;
                    city: string;
                }[];
            };
        } | null;
        id: string;
        type: "SCHOOL" | "COLLEGE" | "UNIVERSITY" | "COACHING" | "TRAINING" | "OTHER";
        name: string;
        status: "DRAFT" | "SUBMITTED" | "UNDER_REVIEW" | "MORE_INFO" | "APPROVED" | "REJECTED" | "WITHDRAWN";
        workspaceId: string;
        kind: "NEW" | "OWNERSHIP_CLAIM";
        website: string;
        description: string;
        legalName: string;
        city: string;
        state: string;
        country: string;
        applicantId: string;
        officialEmail: string;
        officialPhone: string;
        address: string;
        repName: string;
        repPosition: string;
        repEmail: string;
        repPhone: string;
        repAuthority: string;
        reviewMessage: string;
        institutionId: string | null;
        applicant: {
            handle: string;
            displayName: string;
        };
    }>;
    withdraw(ctx: Ctx, aid: string): Promise<{
        acknowledgedAt: string | null;
        submittedAt: string | null;
        decidedAt: string | null;
        createdAt: string;
        updatedAt: string;
        logoMediaId: string | null;
        logoUrl: string | null;
        institution: {
            id: string;
            name: string;
            status: "REVOKED" | "VERIFIED" | "SUSPENDED";
            slug: string;
        } | null;
        files: {
            id: string;
            name: string;
            kind: string;
            bytes: number;
        }[];
        events: {
            action: string;
            note: string;
            internal: boolean;
            createdAt: string;
            by: string | null;
        }[];
        editable: boolean;
        review: {
            role: "ADMIN" | "REVIEWER";
            assignedToMe: boolean;
            reviewer: string | null;
            duplicates: {
                institutions: {
                    slug: string;
                    name: string;
                    city: string;
                    website: string;
                }[];
                applications: {
                    id: string;
                    name: string;
                    city: string;
                }[];
            };
        } | null;
        id: string;
        type: "SCHOOL" | "COLLEGE" | "UNIVERSITY" | "COACHING" | "TRAINING" | "OTHER";
        name: string;
        status: "DRAFT" | "SUBMITTED" | "UNDER_REVIEW" | "MORE_INFO" | "APPROVED" | "REJECTED" | "WITHDRAWN";
        workspaceId: string;
        kind: "NEW" | "OWNERSHIP_CLAIM";
        website: string;
        description: string;
        legalName: string;
        city: string;
        state: string;
        country: string;
        applicantId: string;
        officialEmail: string;
        officialPhone: string;
        address: string;
        repName: string;
        repPosition: string;
        repEmail: string;
        repPhone: string;
        repAuthority: string;
        reviewMessage: string;
        institutionId: string | null;
        applicant: {
            handle: string;
            displayName: string;
        };
    }>;
    addEvidence(ctx: Ctx, aid: string, files?: Files, body?: Record<string, string>): Promise<{
        acknowledgedAt: string | null;
        submittedAt: string | null;
        decidedAt: string | null;
        createdAt: string;
        updatedAt: string;
        logoMediaId: string | null;
        logoUrl: string | null;
        institution: {
            id: string;
            name: string;
            status: "REVOKED" | "VERIFIED" | "SUSPENDED";
            slug: string;
        } | null;
        files: {
            id: string;
            name: string;
            kind: string;
            bytes: number;
        }[];
        events: {
            action: string;
            note: string;
            internal: boolean;
            createdAt: string;
            by: string | null;
        }[];
        editable: boolean;
        review: {
            role: "ADMIN" | "REVIEWER";
            assignedToMe: boolean;
            reviewer: string | null;
            duplicates: {
                institutions: {
                    slug: string;
                    name: string;
                    city: string;
                    website: string;
                }[];
                applications: {
                    id: string;
                    name: string;
                    city: string;
                }[];
            };
        } | null;
        id: string;
        type: "SCHOOL" | "COLLEGE" | "UNIVERSITY" | "COACHING" | "TRAINING" | "OTHER";
        name: string;
        status: "DRAFT" | "SUBMITTED" | "UNDER_REVIEW" | "MORE_INFO" | "APPROVED" | "REJECTED" | "WITHDRAWN";
        workspaceId: string;
        kind: "NEW" | "OWNERSHIP_CLAIM";
        website: string;
        description: string;
        legalName: string;
        city: string;
        state: string;
        country: string;
        applicantId: string;
        officialEmail: string;
        officialPhone: string;
        address: string;
        repName: string;
        repPosition: string;
        repEmail: string;
        repPhone: string;
        repAuthority: string;
        reviewMessage: string;
        institutionId: string | null;
        applicant: {
            handle: string;
            displayName: string;
        };
    }>;
    removeEvidence(ctx: Ctx, aid: string, fid: string): Promise<{
        acknowledgedAt: string | null;
        submittedAt: string | null;
        decidedAt: string | null;
        createdAt: string;
        updatedAt: string;
        logoMediaId: string | null;
        logoUrl: string | null;
        institution: {
            id: string;
            name: string;
            status: "REVOKED" | "VERIFIED" | "SUSPENDED";
            slug: string;
        } | null;
        files: {
            id: string;
            name: string;
            kind: string;
            bytes: number;
        }[];
        events: {
            action: string;
            note: string;
            internal: boolean;
            createdAt: string;
            by: string | null;
        }[];
        editable: boolean;
        review: {
            role: "ADMIN" | "REVIEWER";
            assignedToMe: boolean;
            reviewer: string | null;
            duplicates: {
                institutions: {
                    slug: string;
                    name: string;
                    city: string;
                    website: string;
                }[];
                applications: {
                    id: string;
                    name: string;
                    city: string;
                }[];
            };
        } | null;
        id: string;
        type: "SCHOOL" | "COLLEGE" | "UNIVERSITY" | "COACHING" | "TRAINING" | "OTHER";
        name: string;
        status: "DRAFT" | "SUBMITTED" | "UNDER_REVIEW" | "MORE_INFO" | "APPROVED" | "REJECTED" | "WITHDRAWN";
        workspaceId: string;
        kind: "NEW" | "OWNERSHIP_CLAIM";
        website: string;
        description: string;
        legalName: string;
        city: string;
        state: string;
        country: string;
        applicantId: string;
        officialEmail: string;
        officialPhone: string;
        address: string;
        repName: string;
        repPosition: string;
        repEmail: string;
        repPhone: string;
        repAuthority: string;
        reviewMessage: string;
        institutionId: string | null;
        applicant: {
            handle: string;
            displayName: string;
        };
    }>;
    queue(ctx: Ctx, q: z.output<typeof queueQ>): Promise<{
        items: {
            id: string;
            kind: "NEW" | "OWNERSHIP_CLAIM";
            status: "DRAFT" | "SUBMITTED" | "UNDER_REVIEW" | "MORE_INFO" | "APPROVED" | "REJECTED" | "WITHDRAWN";
            name: string;
            type: "SCHOOL" | "COLLEGE" | "UNIVERSITY" | "COACHING" | "TRAINING" | "OTHER";
            city: string;
            state: string;
            applicant: string;
            submittedAt: string | null;
        }[];
        counts: {
            pending: number;
            review: number;
            info: number;
            approved: number;
            rejected: number;
            disputes: number;
        };
    }>;
    assign(ctx: Ctx, aid: string): Promise<{
        acknowledgedAt: string | null;
        submittedAt: string | null;
        decidedAt: string | null;
        createdAt: string;
        updatedAt: string;
        logoMediaId: string | null;
        logoUrl: string | null;
        institution: {
            id: string;
            name: string;
            status: "REVOKED" | "VERIFIED" | "SUSPENDED";
            slug: string;
        } | null;
        files: {
            id: string;
            name: string;
            kind: string;
            bytes: number;
        }[];
        events: {
            action: string;
            note: string;
            internal: boolean;
            createdAt: string;
            by: string | null;
        }[];
        editable: boolean;
        review: {
            role: "ADMIN" | "REVIEWER";
            assignedToMe: boolean;
            reviewer: string | null;
            duplicates: {
                institutions: {
                    slug: string;
                    name: string;
                    city: string;
                    website: string;
                }[];
                applications: {
                    id: string;
                    name: string;
                    city: string;
                }[];
            };
        } | null;
        id: string;
        type: "SCHOOL" | "COLLEGE" | "UNIVERSITY" | "COACHING" | "TRAINING" | "OTHER";
        name: string;
        status: "DRAFT" | "SUBMITTED" | "UNDER_REVIEW" | "MORE_INFO" | "APPROVED" | "REJECTED" | "WITHDRAWN";
        workspaceId: string;
        kind: "NEW" | "OWNERSHIP_CLAIM";
        website: string;
        description: string;
        legalName: string;
        city: string;
        state: string;
        country: string;
        applicantId: string;
        officialEmail: string;
        officialPhone: string;
        address: string;
        repName: string;
        repPosition: string;
        repEmail: string;
        repPhone: string;
        repAuthority: string;
        reviewMessage: string;
        institutionId: string | null;
        applicant: {
            handle: string;
            displayName: string;
        };
    }>;
    note(ctx: Ctx, aid: string, body: {
        note: string;
    }): Promise<{
        acknowledgedAt: string | null;
        submittedAt: string | null;
        decidedAt: string | null;
        createdAt: string;
        updatedAt: string;
        logoMediaId: string | null;
        logoUrl: string | null;
        institution: {
            id: string;
            name: string;
            status: "REVOKED" | "VERIFIED" | "SUSPENDED";
            slug: string;
        } | null;
        files: {
            id: string;
            name: string;
            kind: string;
            bytes: number;
        }[];
        events: {
            action: string;
            note: string;
            internal: boolean;
            createdAt: string;
            by: string | null;
        }[];
        editable: boolean;
        review: {
            role: "ADMIN" | "REVIEWER";
            assignedToMe: boolean;
            reviewer: string | null;
            duplicates: {
                institutions: {
                    slug: string;
                    name: string;
                    city: string;
                    website: string;
                }[];
                applications: {
                    id: string;
                    name: string;
                    city: string;
                }[];
            };
        } | null;
        id: string;
        type: "SCHOOL" | "COLLEGE" | "UNIVERSITY" | "COACHING" | "TRAINING" | "OTHER";
        name: string;
        status: "DRAFT" | "SUBMITTED" | "UNDER_REVIEW" | "MORE_INFO" | "APPROVED" | "REJECTED" | "WITHDRAWN";
        workspaceId: string;
        kind: "NEW" | "OWNERSHIP_CLAIM";
        website: string;
        description: string;
        legalName: string;
        city: string;
        state: string;
        country: string;
        applicantId: string;
        officialEmail: string;
        officialPhone: string;
        address: string;
        repName: string;
        repPosition: string;
        repEmail: string;
        repPhone: string;
        repAuthority: string;
        reviewMessage: string;
        institutionId: string | null;
        applicant: {
            handle: string;
            displayName: string;
        };
    }>;
    requestInfo(ctx: Ctx, aid: string, body: {
        note: string;
    }): Promise<{
        acknowledgedAt: string | null;
        submittedAt: string | null;
        decidedAt: string | null;
        createdAt: string;
        updatedAt: string;
        logoMediaId: string | null;
        logoUrl: string | null;
        institution: {
            id: string;
            name: string;
            status: "REVOKED" | "VERIFIED" | "SUSPENDED";
            slug: string;
        } | null;
        files: {
            id: string;
            name: string;
            kind: string;
            bytes: number;
        }[];
        events: {
            action: string;
            note: string;
            internal: boolean;
            createdAt: string;
            by: string | null;
        }[];
        editable: boolean;
        review: {
            role: "ADMIN" | "REVIEWER";
            assignedToMe: boolean;
            reviewer: string | null;
            duplicates: {
                institutions: {
                    slug: string;
                    name: string;
                    city: string;
                    website: string;
                }[];
                applications: {
                    id: string;
                    name: string;
                    city: string;
                }[];
            };
        } | null;
        id: string;
        type: "SCHOOL" | "COLLEGE" | "UNIVERSITY" | "COACHING" | "TRAINING" | "OTHER";
        name: string;
        status: "DRAFT" | "SUBMITTED" | "UNDER_REVIEW" | "MORE_INFO" | "APPROVED" | "REJECTED" | "WITHDRAWN";
        workspaceId: string;
        kind: "NEW" | "OWNERSHIP_CLAIM";
        website: string;
        description: string;
        legalName: string;
        city: string;
        state: string;
        country: string;
        applicantId: string;
        officialEmail: string;
        officialPhone: string;
        address: string;
        repName: string;
        repPosition: string;
        repEmail: string;
        repPhone: string;
        repAuthority: string;
        reviewMessage: string;
        institutionId: string | null;
        applicant: {
            handle: string;
            displayName: string;
        };
    }>;
    reject(ctx: Ctx, aid: string, body: {
        note: string;
    }): Promise<{
        acknowledgedAt: string | null;
        submittedAt: string | null;
        decidedAt: string | null;
        createdAt: string;
        updatedAt: string;
        logoMediaId: string | null;
        logoUrl: string | null;
        institution: {
            id: string;
            name: string;
            status: "REVOKED" | "VERIFIED" | "SUSPENDED";
            slug: string;
        } | null;
        files: {
            id: string;
            name: string;
            kind: string;
            bytes: number;
        }[];
        events: {
            action: string;
            note: string;
            internal: boolean;
            createdAt: string;
            by: string | null;
        }[];
        editable: boolean;
        review: {
            role: "ADMIN" | "REVIEWER";
            assignedToMe: boolean;
            reviewer: string | null;
            duplicates: {
                institutions: {
                    slug: string;
                    name: string;
                    city: string;
                    website: string;
                }[];
                applications: {
                    id: string;
                    name: string;
                    city: string;
                }[];
            };
        } | null;
        id: string;
        type: "SCHOOL" | "COLLEGE" | "UNIVERSITY" | "COACHING" | "TRAINING" | "OTHER";
        name: string;
        status: "DRAFT" | "SUBMITTED" | "UNDER_REVIEW" | "MORE_INFO" | "APPROVED" | "REJECTED" | "WITHDRAWN";
        workspaceId: string;
        kind: "NEW" | "OWNERSHIP_CLAIM";
        website: string;
        description: string;
        legalName: string;
        city: string;
        state: string;
        country: string;
        applicantId: string;
        officialEmail: string;
        officialPhone: string;
        address: string;
        repName: string;
        repPosition: string;
        repEmail: string;
        repPhone: string;
        repAuthority: string;
        reviewMessage: string;
        institutionId: string | null;
        applicant: {
            handle: string;
            displayName: string;
        };
    }>;
    approve(ctx: Ctx, aid: string, body: z.output<typeof L.approveApplicationSchema>): Promise<{
        acknowledgedAt: string | null;
        submittedAt: string | null;
        decidedAt: string | null;
        createdAt: string;
        updatedAt: string;
        logoMediaId: string | null;
        logoUrl: string | null;
        institution: {
            id: string;
            name: string;
            status: "REVOKED" | "VERIFIED" | "SUSPENDED";
            slug: string;
        } | null;
        files: {
            id: string;
            name: string;
            kind: string;
            bytes: number;
        }[];
        events: {
            action: string;
            note: string;
            internal: boolean;
            createdAt: string;
            by: string | null;
        }[];
        editable: boolean;
        review: {
            role: "ADMIN" | "REVIEWER";
            assignedToMe: boolean;
            reviewer: string | null;
            duplicates: {
                institutions: {
                    slug: string;
                    name: string;
                    city: string;
                    website: string;
                }[];
                applications: {
                    id: string;
                    name: string;
                    city: string;
                }[];
            };
        } | null;
        id: string;
        type: "SCHOOL" | "COLLEGE" | "UNIVERSITY" | "COACHING" | "TRAINING" | "OTHER";
        name: string;
        status: "DRAFT" | "SUBMITTED" | "UNDER_REVIEW" | "MORE_INFO" | "APPROVED" | "REJECTED" | "WITHDRAWN";
        workspaceId: string;
        kind: "NEW" | "OWNERSHIP_CLAIM";
        website: string;
        description: string;
        legalName: string;
        city: string;
        state: string;
        country: string;
        applicantId: string;
        officialEmail: string;
        officialPhone: string;
        address: string;
        repName: string;
        repPosition: string;
        repEmail: string;
        repPhone: string;
        repAuthority: string;
        reviewMessage: string;
        institutionId: string | null;
        applicant: {
            handle: string;
            displayName: string;
        };
    }>;
    platformInstitutions(ctx: Ctx, q: z.output<typeof platformStatusQ>): Promise<{
        id: string;
        slug: string;
        name: string;
        type: "SCHOOL" | "COLLEGE" | "UNIVERSITY" | "COACHING" | "TRAINING" | "OTHER";
        city: string;
        status: "REVOKED" | "VERIFIED" | "SUSPENDED";
        verifiedAt: string;
        lastNote: string;
    }[]>;
    setStatus(ctx: Ctx, iid: string, body: z.output<typeof statusBody>): Promise<{
        status: "REVOKED" | "VERIFIED" | "SUSPENDED";
    }>;
    workspace(ctx: Ctx, iid: string): Promise<{
        id: string;
        slug: string;
        name: string;
        type: "SCHOOL" | "COLLEGE" | "UNIVERSITY" | "COACHING" | "TRAINING" | "OTHER";
        status: "REVOKED" | "VERIFIED" | "SUSPENDED";
        legalName: string;
        city: string;
        state: string;
        country: string;
        logoUrl: string | null;
        coverUrl: string | null;
        profile: {
            description: string;
            website: string;
            publicEmail: string;
            publicPhone: string;
            programsOffered: string[];
            acceptsStaffRequests: boolean;
            acceptsEnrollmentClaims: boolean;
        };
        official: {
            handle: string;
            mine: boolean;
        } | null;
        verifiedAt: string;
        years: {
            id: string;
            name: string;
            isCurrent: boolean;
        }[];
        membershipId: string;
        roles: string[];
        permissions: ("institution.profile.update" | "institution.members.read" | "institution.members.invite" | "institution.members.approve" | "institution.members.revoke" | "institution.roles.manage" | "institution.structure.manage" | "institution.classes.read" | "institution.classes.create" | "institution.classes.update" | "institution.classes.assign_teacher" | "institution.students.read" | "institution.students.manage" | "institution.students.verify_enrollment" | "institution.guardians.review" | "institution.announcements.publish" | "institution.audit.read")[];
        classTeacherOf: string[];
        teaches: number;
    }>;
    overview(ctx: Ctx, iid: string): Promise<{
        staff: number | null;
        staffRequests: number | null;
        classes: number | null;
        students: number | null;
        linkedStudents: number | null;
        claims: number | null;
        guardians: number | null;
    }>;
    profile(ctx: Ctx, iid: string, body: z.output<typeof L.institutionProfileSchema>): Promise<{
        id: string;
        slug: string;
        name: string;
        type: "SCHOOL" | "COLLEGE" | "UNIVERSITY" | "COACHING" | "TRAINING" | "OTHER";
        status: "REVOKED" | "VERIFIED" | "SUSPENDED";
        legalName: string;
        city: string;
        state: string;
        country: string;
        logoUrl: string | null;
        coverUrl: string | null;
        profile: {
            description: string;
            website: string;
            publicEmail: string;
            publicPhone: string;
            programsOffered: string[];
            acceptsStaffRequests: boolean;
            acceptsEnrollmentClaims: boolean;
        };
        official: {
            handle: string;
            mine: boolean;
        } | null;
        verifiedAt: string;
        years: {
            id: string;
            name: string;
            isCurrent: boolean;
        }[];
        membershipId: string;
        roles: string[];
        permissions: ("institution.profile.update" | "institution.members.read" | "institution.members.invite" | "institution.members.approve" | "institution.members.revoke" | "institution.roles.manage" | "institution.structure.manage" | "institution.classes.read" | "institution.classes.create" | "institution.classes.update" | "institution.classes.assign_teacher" | "institution.students.read" | "institution.students.manage" | "institution.students.verify_enrollment" | "institution.guardians.review" | "institution.announcements.publish" | "institution.audit.read")[];
        classTeacherOf: string[];
        teaches: number;
    }>;
    linkOfficial(ctx: Ctx, iid: string): Promise<{
        id: string;
        slug: string;
        name: string;
        type: "SCHOOL" | "COLLEGE" | "UNIVERSITY" | "COACHING" | "TRAINING" | "OTHER";
        status: "REVOKED" | "VERIFIED" | "SUSPENDED";
        legalName: string;
        city: string;
        state: string;
        country: string;
        logoUrl: string | null;
        coverUrl: string | null;
        profile: {
            description: string;
            website: string;
            publicEmail: string;
            publicPhone: string;
            programsOffered: string[];
            acceptsStaffRequests: boolean;
            acceptsEnrollmentClaims: boolean;
        };
        official: {
            handle: string;
            mine: boolean;
        } | null;
        verifiedAt: string;
        years: {
            id: string;
            name: string;
            isCurrent: boolean;
        }[];
        membershipId: string;
        roles: string[];
        permissions: ("institution.profile.update" | "institution.members.read" | "institution.members.invite" | "institution.members.approve" | "institution.members.revoke" | "institution.roles.manage" | "institution.structure.manage" | "institution.classes.read" | "institution.classes.create" | "institution.classes.update" | "institution.classes.assign_teacher" | "institution.students.read" | "institution.students.manage" | "institution.students.verify_enrollment" | "institution.guardians.review" | "institution.announcements.publish" | "institution.audit.read")[];
        classTeacherOf: string[];
        teaches: number;
    }>;
    unlinkOfficial(ctx: Ctx, iid: string): Promise<{
        id: string;
        slug: string;
        name: string;
        type: "SCHOOL" | "COLLEGE" | "UNIVERSITY" | "COACHING" | "TRAINING" | "OTHER";
        status: "REVOKED" | "VERIFIED" | "SUSPENDED";
        legalName: string;
        city: string;
        state: string;
        country: string;
        logoUrl: string | null;
        coverUrl: string | null;
        profile: {
            description: string;
            website: string;
            publicEmail: string;
            publicPhone: string;
            programsOffered: string[];
            acceptsStaffRequests: boolean;
            acceptsEnrollmentClaims: boolean;
        };
        official: {
            handle: string;
            mine: boolean;
        } | null;
        verifiedAt: string;
        years: {
            id: string;
            name: string;
            isCurrent: boolean;
        }[];
        membershipId: string;
        roles: string[];
        permissions: ("institution.profile.update" | "institution.members.read" | "institution.members.invite" | "institution.members.approve" | "institution.members.revoke" | "institution.roles.manage" | "institution.structure.manage" | "institution.classes.read" | "institution.classes.create" | "institution.classes.update" | "institution.classes.assign_teacher" | "institution.students.read" | "institution.students.manage" | "institution.students.verify_enrollment" | "institution.guardians.review" | "institution.announcements.publish" | "institution.audit.read")[];
        classTeacherOf: string[];
        teaches: number;
    }>;
    audit(ctx: Ctx, iid: string, q: {
        cursor?: string;
    }): Promise<{
        items: {
            id: string;
            action: string;
            summary: string;
            by: string;
            createdAt: string;
        }[];
        nextCursor: string | null;
    }>;
    members(ctx: Ctx, iid: string): Promise<{
        id: string;
        user: import("@ischoolie/shared/types").UserDTO;
        status: "REJECTED" | "ACTIVE" | "REQUESTED" | "INVITED" | "REVOKED" | "SUSPENDED" | "DECLINED" | "LEFT" | "EXPIRED";
        title: string;
        professionalName: string;
        subjects: string[];
        application: {
            qualifications: string;
            experience: string;
            message: string;
            note: string;
        } | null;
        roles: ("CLASS_TEACHER" | "SUBJECT_TEACHER" | "OWNER" | "PRINCIPAL" | "ACADEMIC_DIRECTOR" | "DEPARTMENT_HEAD" | "REGISTRAR" | "ADMISSIONS_OFFICER" | "WELFARE_OFFICER" | "EXAM_OFFICER" | "ATTENDANCE_COORDINATOR" | "TIMETABLE_COORDINATOR" | "FINANCE_OFFICER" | "ACCOUNTS_CLERK" | "LIBRARIAN" | "TRANSPORT_COORDINATOR" | "HOSTEL_ADMIN" | "SUPPORT_STAFF")[];
        startedAt: string | null;
        expiresOn: string | null;
        isMe: boolean;
    }[]>;
    invite(ctx: Ctx, iid: string, body: z.output<typeof L.inviteMemberSchema>): Promise<{
        id: string;
        user: import("@ischoolie/shared/types").UserDTO;
        status: "REJECTED" | "ACTIVE" | "REQUESTED" | "INVITED" | "REVOKED" | "SUSPENDED" | "DECLINED" | "LEFT" | "EXPIRED";
        title: string;
        professionalName: string;
        subjects: string[];
        application: {
            qualifications: string;
            experience: string;
            message: string;
            note: string;
        } | null;
        roles: ("CLASS_TEACHER" | "SUBJECT_TEACHER" | "OWNER" | "PRINCIPAL" | "ACADEMIC_DIRECTOR" | "DEPARTMENT_HEAD" | "REGISTRAR" | "ADMISSIONS_OFFICER" | "WELFARE_OFFICER" | "EXAM_OFFICER" | "ATTENDANCE_COORDINATOR" | "TIMETABLE_COORDINATOR" | "FINANCE_OFFICER" | "ACCOUNTS_CLERK" | "LIBRARIAN" | "TRANSPORT_COORDINATOR" | "HOSTEL_ADMIN" | "SUPPORT_STAFF")[];
        startedAt: string | null;
        expiresOn: string | null;
        isMe: boolean;
    }[]>;
    reviewMember(ctx: Ctx, iid: string, mid: string, body: z.output<typeof L.reviewMemberSchema>): Promise<{
        id: string;
        user: import("@ischoolie/shared/types").UserDTO;
        status: "REJECTED" | "ACTIVE" | "REQUESTED" | "INVITED" | "REVOKED" | "SUSPENDED" | "DECLINED" | "LEFT" | "EXPIRED";
        title: string;
        professionalName: string;
        subjects: string[];
        application: {
            qualifications: string;
            experience: string;
            message: string;
            note: string;
        } | null;
        roles: ("CLASS_TEACHER" | "SUBJECT_TEACHER" | "OWNER" | "PRINCIPAL" | "ACADEMIC_DIRECTOR" | "DEPARTMENT_HEAD" | "REGISTRAR" | "ADMISSIONS_OFFICER" | "WELFARE_OFFICER" | "EXAM_OFFICER" | "ATTENDANCE_COORDINATOR" | "TIMETABLE_COORDINATOR" | "FINANCE_OFFICER" | "ACCOUNTS_CLERK" | "LIBRARIAN" | "TRANSPORT_COORDINATOR" | "HOSTEL_ADMIN" | "SUPPORT_STAFF")[];
        startedAt: string | null;
        expiresOn: string | null;
        isMe: boolean;
    }[]>;
    roles(ctx: Ctx, iid: string, mid: string, body: z.output<typeof L.memberRolesSchema>): Promise<{
        id: string;
        user: import("@ischoolie/shared/types").UserDTO;
        status: "REJECTED" | "ACTIVE" | "REQUESTED" | "INVITED" | "REVOKED" | "SUSPENDED" | "DECLINED" | "LEFT" | "EXPIRED";
        title: string;
        professionalName: string;
        subjects: string[];
        application: {
            qualifications: string;
            experience: string;
            message: string;
            note: string;
        } | null;
        roles: ("CLASS_TEACHER" | "SUBJECT_TEACHER" | "OWNER" | "PRINCIPAL" | "ACADEMIC_DIRECTOR" | "DEPARTMENT_HEAD" | "REGISTRAR" | "ADMISSIONS_OFFICER" | "WELFARE_OFFICER" | "EXAM_OFFICER" | "ATTENDANCE_COORDINATOR" | "TIMETABLE_COORDINATOR" | "FINANCE_OFFICER" | "ACCOUNTS_CLERK" | "LIBRARIAN" | "TRANSPORT_COORDINATOR" | "HOSTEL_ADMIN" | "SUPPORT_STAFF")[];
        startedAt: string | null;
        expiresOn: string | null;
        isMe: boolean;
    }[]>;
    memberStatus(ctx: Ctx, iid: string, mid: string, body: z.output<typeof L.memberStatusSchema>): Promise<{
        id: string;
        user: import("@ischoolie/shared/types").UserDTO;
        status: "REJECTED" | "ACTIVE" | "REQUESTED" | "INVITED" | "REVOKED" | "SUSPENDED" | "DECLINED" | "LEFT" | "EXPIRED";
        title: string;
        professionalName: string;
        subjects: string[];
        application: {
            qualifications: string;
            experience: string;
            message: string;
            note: string;
        } | null;
        roles: ("CLASS_TEACHER" | "SUBJECT_TEACHER" | "OWNER" | "PRINCIPAL" | "ACADEMIC_DIRECTOR" | "DEPARTMENT_HEAD" | "REGISTRAR" | "ADMISSIONS_OFFICER" | "WELFARE_OFFICER" | "EXAM_OFFICER" | "ATTENDANCE_COORDINATOR" | "TIMETABLE_COORDINATOR" | "FINANCE_OFFICER" | "ACCOUNTS_CLERK" | "LIBRARIAN" | "TRANSPORT_COORDINATOR" | "HOSTEL_ADMIN" | "SUPPORT_STAFF")[];
        startedAt: string | null;
        expiresOn: string | null;
        isMe: boolean;
    }[]>;
    structure(ctx: Ctx, iid: string): Promise<{
        years: {
            id: string;
            name: string;
            startsOn: string;
            endsOn: string;
            isCurrent: boolean;
        }[];
        terms: {
            id: string;
            name: string;
            yearId: string;
            startsOn: string;
            endsOn: string;
        }[];
        departments: {
            id: string;
            name: string;
        }[];
        programs: {
            id: string;
            name: string;
            departmentId: string | null;
        }[];
        subjects: {
            id: string;
            name: string;
            code: string;
            departmentId: string | null;
        }[];
    }>;
    addStructure(ctx: Ctx, iid: string, k: L.StructureKind, body: unknown): Promise<{
        years: {
            id: string;
            name: string;
            startsOn: string;
            endsOn: string;
            isCurrent: boolean;
        }[];
        terms: {
            id: string;
            name: string;
            yearId: string;
            startsOn: string;
            endsOn: string;
        }[];
        departments: {
            id: string;
            name: string;
        }[];
        programs: {
            id: string;
            name: string;
            departmentId: string | null;
        }[];
        subjects: {
            id: string;
            name: string;
            code: string;
            departmentId: string | null;
        }[];
    }>;
    saveStructure(ctx: Ctx, iid: string, k: L.StructureKind, item: string, body: unknown): Promise<{
        years: {
            id: string;
            name: string;
            startsOn: string;
            endsOn: string;
            isCurrent: boolean;
        }[];
        terms: {
            id: string;
            name: string;
            yearId: string;
            startsOn: string;
            endsOn: string;
        }[];
        departments: {
            id: string;
            name: string;
        }[];
        programs: {
            id: string;
            name: string;
            departmentId: string | null;
        }[];
        subjects: {
            id: string;
            name: string;
            code: string;
            departmentId: string | null;
        }[];
    }>;
    deleteStructure(ctx: Ctx, iid: string, k: L.StructureKind, item: string): Promise<{
        years: {
            id: string;
            name: string;
            startsOn: string;
            endsOn: string;
            isCurrent: boolean;
        }[];
        terms: {
            id: string;
            name: string;
            yearId: string;
            startsOn: string;
            endsOn: string;
        }[];
        departments: {
            id: string;
            name: string;
        }[];
        programs: {
            id: string;
            name: string;
            departmentId: string | null;
        }[];
        subjects: {
            id: string;
            name: string;
            code: string;
            departmentId: string | null;
        }[];
    }>;
    classes(ctx: Ctx, iid: string, q: {
        year?: string;
    }): Promise<{
        id: string;
        label: string;
        yearId: string;
        year: string;
        status: "DRAFT" | "ACTIVE" | "ARCHIVED";
        classTeacher: string | null;
        students: number;
    }[]>;
    createClass(ctx: Ctx, iid: string, body: z.output<typeof L.createClassSchema>): Promise<{
        id: string;
    }>;
    getClass(ctx: Ctx, iid: string, cid: string): Promise<{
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
        resources: {
            id: string;
            title: string;
            description: string;
            url: string | null;
            subject: string | null;
            file: {
                id: string;
                name: string;
                bytes: number;
            };
            createdAt: string;
        }[];
        can: {
            assign: boolean;
            read: boolean;
            roster: boolean;
            records: boolean;
            reviewEnrollment: boolean;
            publish: boolean;
            update: boolean;
        };
        id: string;
        label: string;
        grade: string;
        section: string;
        status: "DRAFT" | "ACTIVE" | "ARCHIVED";
        year: string;
        program: string | null;
        teachers: {
            id: string;
            membershipId: string;
            kind: "CLASS_TEACHER" | "SUBJECT_TEACHER";
            name: string;
            subject: string | null;
        }[];
    }>;
    updateClass(ctx: Ctx, iid: string, cid: string, body: z.output<typeof L.updateClassSchema>): Promise<{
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
        resources: {
            id: string;
            title: string;
            description: string;
            url: string | null;
            subject: string | null;
            file: {
                id: string;
                name: string;
                bytes: number;
            };
            createdAt: string;
        }[];
        can: {
            assign: boolean;
            read: boolean;
            roster: boolean;
            records: boolean;
            reviewEnrollment: boolean;
            publish: boolean;
            update: boolean;
        };
        id: string;
        label: string;
        grade: string;
        section: string;
        status: "DRAFT" | "ACTIVE" | "ARCHIVED";
        year: string;
        program: string | null;
        teachers: {
            id: string;
            membershipId: string;
            kind: "CLASS_TEACHER" | "SUBJECT_TEACHER";
            name: string;
            subject: string | null;
        }[];
    }>;
    assignTeacher(ctx: Ctx, iid: string, cid: string, body: z.output<typeof L.assignTeacherSchema>): Promise<{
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
        resources: {
            id: string;
            title: string;
            description: string;
            url: string | null;
            subject: string | null;
            file: {
                id: string;
                name: string;
                bytes: number;
            };
            createdAt: string;
        }[];
        can: {
            assign: boolean;
            read: boolean;
            roster: boolean;
            records: boolean;
            reviewEnrollment: boolean;
            publish: boolean;
            update: boolean;
        };
        id: string;
        label: string;
        grade: string;
        section: string;
        status: "DRAFT" | "ACTIVE" | "ARCHIVED";
        year: string;
        program: string | null;
        teachers: {
            id: string;
            membershipId: string;
            kind: "CLASS_TEACHER" | "SUBJECT_TEACHER";
            name: string;
            subject: string | null;
        }[];
    }>;
    endAssignment(ctx: Ctx, iid: string, cid: string, item: string): Promise<{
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
        resources: {
            id: string;
            title: string;
            description: string;
            url: string | null;
            subject: string | null;
            file: {
                id: string;
                name: string;
                bytes: number;
            };
            createdAt: string;
        }[];
        can: {
            assign: boolean;
            read: boolean;
            roster: boolean;
            records: boolean;
            reviewEnrollment: boolean;
            publish: boolean;
            update: boolean;
        };
        id: string;
        label: string;
        grade: string;
        section: string;
        status: "DRAFT" | "ACTIVE" | "ARCHIVED";
        year: string;
        program: string | null;
        teachers: {
            id: string;
            membershipId: string;
            kind: "CLASS_TEACHER" | "SUBJECT_TEACHER";
            name: string;
            subject: string | null;
        }[];
    }>;
    /** Multipart: the details as text fields, plus an optional file. */
    addResource(ctx: Ctx, iid: string, cid: string, files?: Files, body?: Record<string, unknown>): Promise<{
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
        resources: {
            id: string;
            title: string;
            description: string;
            url: string | null;
            subject: string | null;
            file: {
                id: string;
                name: string;
                bytes: number;
            };
            createdAt: string;
        }[];
        can: {
            assign: boolean;
            read: boolean;
            roster: boolean;
            records: boolean;
            reviewEnrollment: boolean;
            publish: boolean;
            update: boolean;
        };
        id: string;
        label: string;
        grade: string;
        section: string;
        status: "DRAFT" | "ACTIVE" | "ARCHIVED";
        year: string;
        program: string | null;
        teachers: {
            id: string;
            membershipId: string;
            kind: "CLASS_TEACHER" | "SUBJECT_TEACHER";
            name: string;
            subject: string | null;
        }[];
    }>;
    deleteResource(ctx: Ctx, iid: string, cid: string, item: string): Promise<{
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
        resources: {
            id: string;
            title: string;
            description: string;
            url: string | null;
            subject: string | null;
            file: {
                id: string;
                name: string;
                bytes: number;
            };
            createdAt: string;
        }[];
        can: {
            assign: boolean;
            read: boolean;
            roster: boolean;
            records: boolean;
            reviewEnrollment: boolean;
            publish: boolean;
            update: boolean;
        };
        id: string;
        label: string;
        grade: string;
        section: string;
        status: "DRAFT" | "ACTIVE" | "ARCHIVED";
        year: string;
        program: string | null;
        teachers: {
            id: string;
            membershipId: string;
            kind: "CLASS_TEACHER" | "SUBJECT_TEACHER";
            name: string;
            subject: string | null;
        }[];
    }>;
    announcements(ctx: Ctx, iid: string): Promise<{
        id: string;
        audience: "PUBLIC" | "STAFF" | "MEMBERS" | "CLASS";
        classId: string | null;
        className: string | null;
        title: string;
        body: string;
        author: string;
        createdAt: string;
    }[]>;
    announce(ctx: Ctx, iid: string, body: z.output<typeof L.announcementSchema>): Promise<{
        ok: boolean;
    }>;
    deleteAnnouncement(ctx: Ctx, iid: string, item: string): Promise<{
        ok: boolean;
    }>;
    students(ctx: Ctx, iid: string, q: z.output<typeof studentsQ>): Promise<{
        items: {
            id: string;
            fullName: string;
            status: "WITHDRAWN" | "ACTIVE" | "SUSPENDED";
            classId: string | null;
            className: string | null;
            rollNumber: string;
            record: {
                admissionNo: string;
                birthDate: string | null;
                account: import("@ischoolie/shared/types").UserDTO | null;
                codePending: boolean;
            } | null;
        }[];
        nextCursor: string | null;
    }>;
    addStudent(ctx: Ctx, iid: string, body: z.output<typeof L.studentSchema>): Promise<{
        added: number;
    }>;
    importStudents(ctx: Ctx, iid: string, body: z.output<typeof L.importStudentsSchema>): Promise<{
        added: number;
    }>;
    move(ctx: Ctx, iid: string, sid: string, body: z.output<typeof L.moveStudentSchema>): Promise<{
        ok: boolean;
    }>;
    studentStatus(ctx: Ctx, iid: string, sid: string, body: {
        action: "suspend" | "reactivate" | "withdraw" | "unlink";
    }): Promise<{
        ok: boolean;
    }>;
    studentCode(ctx: Ctx, iid: string, sid: string): Promise<{
        code: string;
        expiresAt: string;
    }>;
    claims(ctx: Ctx, iid: string, q: z.output<typeof enrollmentQ>): Promise<{
        id: string;
        status: "APPROVED" | "REJECTED" | "PENDING" | "NEEDS_INFO" | "DUPLICATE" | "CANCELED";
        user: import("@ischoolie/shared/types").UserDTO;
        fullName: string;
        admissionNo: string;
        rollNumber: string;
        note: string;
        classId: string | null;
        className: string | null;
        codeVerified: boolean;
        escalated: boolean;
        flagged: boolean;
        method: string | null;
        reviewMessage: string;
        createdAt: string;
        matches: {
            id: string;
            fullName: string;
            admissionNo: string;
            rollNumber: string;
            className: string | null;
            linked: boolean;
            on: string[];
        }[];
        warnings: string[];
    }[]>;
    decideClaim(ctx: Ctx, iid: string, cid: string, body: z.output<typeof L.decideClaimSchema>): Promise<{
        ok: boolean;
    }>;
    guardians(ctx: Ctx, iid: string): Promise<{
        id: string;
        status: "REJECTED" | "ACTIVE" | "REQUESTED" | "INVITED" | "PENDING_REVIEW" | "REVOKED";
        guardianName: string;
        relationship: string;
        phone: string;
        email: string;
        student: {
            name: string;
            admissionNo: string;
            adult: boolean;
        };
        guardian: import("@ischoolie/shared/types").UserDTO | null;
        files: {
            id: string;
            name: string;
        }[];
        contactMethod: string | null;
        relationshipMethod: string | null;
        studentConsented: boolean;
        scopes: string[];
        codePending: boolean;
        createdAt: string;
    }[]>;
    inviteGuardian(ctx: Ctx, iid: string, body: z.output<typeof L.guardianDetailsSchema> & {
        studentId: string;
    }): Promise<{
        code: string;
        expiresAt: string;
    }>;
    guardianCode(ctx: Ctx, iid: string, link: string): Promise<{
        code: string;
        expiresAt: string;
    }>;
    decideGuardian(ctx: Ctx, iid: string, link: string, body: z.output<typeof L.decideGuardianSchema>): Promise<{
        id: string;
        status: "REJECTED" | "ACTIVE" | "REQUESTED" | "INVITED" | "PENDING_REVIEW" | "REVOKED";
        guardianName: string;
        relationship: string;
        phone: string;
        email: string;
        student: {
            name: string;
            admissionNo: string;
            adult: boolean;
        };
        guardian: import("@ischoolie/shared/types").UserDTO | null;
        files: {
            id: string;
            name: string;
        }[];
        contactMethod: string | null;
        relationshipMethod: string | null;
        studentConsented: boolean;
        scopes: string[];
        codePending: boolean;
        createdAt: string;
    }[]>;
    revokeGuardian(ctx: Ctx, iid: string, link: string): Promise<{
        id: string;
        status: "REJECTED" | "ACTIVE" | "REQUESTED" | "INVITED" | "PENDING_REVIEW" | "REVOKED";
        guardianName: string;
        relationship: string;
        phone: string;
        email: string;
        student: {
            name: string;
            admissionNo: string;
            adult: boolean;
        };
        guardian: import("@ischoolie/shared/types").UserDTO | null;
        files: {
            id: string;
            name: string;
        }[];
        contactMethod: string | null;
        relationshipMethod: string | null;
        studentConsented: boolean;
        scopes: string[];
        codePending: boolean;
        createdAt: string;
    }[]>;
}
export {};
