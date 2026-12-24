/** Academic structure, classes, teaching assignments, announcements, class resources and the overview. Ported from web/src/server/institutions/academics.ts. */
import type { z } from "zod";
import type { FileStorage } from "../social/storage";
import type { Scope } from "../social/scope";
import { type StructureKind } from "@ischoolie/shared/institutions";
import type { announcementSchema, assignTeacherSchema, createClassSchema, resourceSchema, updateClassSchema } from "@ischoolie/shared/institutions";
import { type UploadedDoc } from "./files";
export declare function structure(s: Scope, institutionId: string): Promise<{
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
/** Creates (id null) or updates one item. Related ids are tied to this institution by the database. */
export declare function saveStructure(s: Scope, institutionId: string, kind: StructureKind, id: string | null, body: unknown): Promise<{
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
export declare function deleteStructure(s: Scope, institutionId: string, kind: StructureKind, id: string): Promise<{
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
export declare function listClasses(s: Scope, institutionId: string, yearId?: string): Promise<{
    id: string;
    label: string;
    yearId: string;
    year: string;
    status: "DRAFT" | "ACTIVE" | "ARCHIVED";
    classTeacher: string | null;
    students: number;
}[]>;
export declare function getClass(s: Scope, institutionId: string, classId: string): Promise<{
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
export declare function createClass(s: Scope, institutionId: string, d: z.infer<typeof createClassSchema>): Promise<{
    id: string;
}>;
export declare function updateClass(s: Scope, institutionId: string, classId: string, d: z.infer<typeof updateClassSchema>): Promise<{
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
/** Assigning a new class teacher ends the previous one's responsibility; history is kept. */
export declare function assignTeacher(s: Scope, institutionId: string, classId: string, d: z.infer<typeof assignTeacherSchema>): Promise<{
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
export declare function endAssignment(s: Scope, institutionId: string, classId: string, assignmentId: string): Promise<{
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
export declare function listAnnouncements(s: Scope, institutionId: string): Promise<{
    id: string;
    audience: "PUBLIC" | "STAFF" | "MEMBERS" | "CLASS";
    classId: string | null;
    className: string | null;
    title: string;
    body: string;
    author: string;
    createdAt: string;
}[]>;
export declare function createAnnouncement(s: Scope, institutionId: string, d: z.infer<typeof announcementSchema>): Promise<{
    ok: boolean;
}>;
export declare function deleteAnnouncement(s: Scope, institutionId: string, id: string): Promise<{
    ok: boolean;
}>;
export declare function addResource(s: Scope, storage: FileStorage, institutionId: string, classId: string, d: z.infer<typeof resourceSchema>, file: UploadedDoc | null): Promise<{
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
export declare function deleteResource(s: Scope, storage: FileStorage, institutionId: string, classId: string, id: string): Promise<{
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
/** Counts from current rows, limited to what this person may see (null = not theirs to see). */
export declare function overview(s: Scope, institutionId: string): Promise<{
    staff: number | null;
    staffRequests: number | null;
    classes: number | null;
    students: number | null;
    linkedStudents: number | null;
    claims: number | null;
    guardians: number | null;
}>;
