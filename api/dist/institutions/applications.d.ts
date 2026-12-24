/**
 * Institution applications and iSchoolie's verification decisions. Ported from
 * web/src/server/institutions/applications.ts.
 *
 * Draft → Submitted → Under review → Approved / Rejected, with "More information required" and
 * resubmission in between. An Institution (and so a workspace, an owner and a badge) is created
 * only by `approve`. Taking over an institution that already exists is a separate ownership claim
 * with its own review.
 */
import type { z } from "zod";
import type { FileStorage } from "../social/storage";
import type { Scope } from "../social/scope";
import type { applicationDraftSchema, approveApplicationSchema } from "@ischoolie/shared/institutions";
import { type UploadedDoc } from "./files";
export declare function createApplication(s: Scope, input: {
    institutionSlug?: string;
}): Promise<{
    id: string;
}>;
export declare function updateApplication(s: Scope, id: string, data: z.infer<typeof applicationDraftSchema>): Promise<{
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
export declare function addEvidence(s: Scope, storage: FileStorage, id: string, file: UploadedDoc, kind: string): Promise<{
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
export declare function removeEvidence(s: Scope, storage: FileStorage, id: string, fileId: string): Promise<{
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
export declare function submitApplication(s: Scope, id: string, input: {
    notDuplicate: boolean;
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
export declare function withdrawApplication(s: Scope, id: string): Promise<{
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
/** The applicant's own view, or a platform reviewer's (with internal notes and duplicate checks). */
export declare function getApplication(s: Scope, id: string): Promise<{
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
declare const QUEUES: {
    readonly pending: readonly ["SUBMITTED"];
    readonly review: readonly ["UNDER_REVIEW"];
    readonly info: readonly ["MORE_INFO"];
    readonly approved: readonly ["APPROVED"];
    readonly rejected: readonly ["REJECTED"];
};
export type Queue = keyof typeof QUEUES | "disputes";
export declare function reviewQueue(s: Scope, queue: Queue): Promise<{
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
/** Takes the application for review (or takes it over from another reviewer). */
export declare function assignReview(s: Scope, id: string): Promise<{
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
export declare function addReviewNote(s: Scope, id: string, note: string): Promise<{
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
/** Ask for more information, or reject. Only the assigned reviewer decides. */
export declare function sendBack(s: Scope, id: string, status: "MORE_INFO" | "REJECTED", note: string): Promise<{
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
export declare function approveApplication(s: Scope, id: string, input: z.infer<typeof approveApplicationSchema>): Promise<{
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
export declare function platformInstitutions(s: Scope, status?: "VERIFIED" | "SUSPENDED" | "REVOKED"): Promise<{
    id: string;
    slug: string;
    name: string;
    type: "SCHOOL" | "COLLEGE" | "UNIVERSITY" | "COACHING" | "TRAINING" | "OTHER";
    city: string;
    status: "REVOKED" | "VERIFIED" | "SUSPENDED";
    verifiedAt: string;
    lastNote: string;
}[]>;
/** Suspend, reinstate or revoke. Badges, search and access follow at once: they read this status. */
export declare function setInstitutionStatus(s: Scope, id: string, action: "suspend" | "reinstate" | "revoke", note: string): Promise<{
    status: "REVOKED" | "VERIFIED" | "SUSPENDED";
}>;
export {};
