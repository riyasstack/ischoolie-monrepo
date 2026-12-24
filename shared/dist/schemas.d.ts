/** Validation shared by client forms and server handlers. */
import { z } from "zod";
export declare const idSchema: z.ZodString;
export declare const pollSchema: z.ZodObject<{
    choices: z.ZodArray<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>>;
    durationMinutes: z.ZodNumber;
}, z.core.$strip>;
export declare const composeItemSchema: z.ZodObject<{
    text: z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>;
    mediaIds: z.ZodDefault<z.ZodArray<z.ZodString>>;
    poll: z.ZodDefault<z.ZodNullable<z.ZodObject<{
        choices: z.ZodArray<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>>;
        durationMinutes: z.ZodNumber;
    }, z.core.$strip>>>;
}, z.core.$strip>;
export declare const replyAudienceSchema: z.ZodEnum<{
    EVERYONE: "EVERYONE";
    FOLLOWING: "FOLLOWING";
    MENTIONED: "MENTIONED";
}>;
export declare const composeSchema: z.ZodObject<{
    items: z.ZodArray<z.ZodObject<{
        text: z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>;
        mediaIds: z.ZodDefault<z.ZodArray<z.ZodString>>;
        poll: z.ZodDefault<z.ZodNullable<z.ZodObject<{
            choices: z.ZodArray<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>>;
            durationMinutes: z.ZodNumber;
        }, z.core.$strip>>>;
    }, z.core.$strip>>;
    replyAudience: z.ZodDefault<z.ZodEnum<{
        EVERYONE: "EVERYONE";
        FOLLOWING: "FOLLOWING";
        MENTIONED: "MENTIONED";
    }>>;
    replyToId: z.ZodDefault<z.ZodNullable<z.ZodString>>;
    quotedPostId: z.ZodDefault<z.ZodNullable<z.ZodString>>;
}, z.core.$strip>;
export declare const createPostSchema: z.ZodObject<{
    items: z.ZodArray<z.ZodObject<{
        text: z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>;
        mediaIds: z.ZodDefault<z.ZodArray<z.ZodString>>;
        poll: z.ZodDefault<z.ZodNullable<z.ZodObject<{
            choices: z.ZodArray<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>>;
            durationMinutes: z.ZodNumber;
        }, z.core.$strip>>>;
    }, z.core.$strip>>;
    replyAudience: z.ZodDefault<z.ZodEnum<{
        EVERYONE: "EVERYONE";
        FOLLOWING: "FOLLOWING";
        MENTIONED: "MENTIONED";
    }>>;
    replyToId: z.ZodDefault<z.ZodNullable<z.ZodString>>;
    quotedPostId: z.ZodDefault<z.ZodNullable<z.ZodString>>;
    clientKey: z.ZodString;
}, z.core.$strip>;
export declare const draftSchema: z.ZodObject<{
    payload: z.ZodObject<{
        items: z.ZodArray<z.ZodObject<{
            text: z.ZodString;
            mediaIds: z.ZodDefault<z.ZodArray<z.ZodString>>;
            poll: z.ZodDefault<z.ZodNullable<z.ZodObject<{
                choices: z.ZodArray<z.ZodString>;
                durationMinutes: z.ZodNumber;
            }, z.core.$strip>>>;
        }, z.core.$strip>>;
        replyAudience: z.ZodDefault<z.ZodEnum<{
            EVERYONE: "EVERYONE";
            FOLLOWING: "FOLLOWING";
            MENTIONED: "MENTIONED";
        }>>;
        replyToId: z.ZodDefault<z.ZodNullable<z.ZodString>>;
        quotedPostId: z.ZodDefault<z.ZodNullable<z.ZodString>>;
    }, z.core.$strip>;
}, z.core.$strip>;
export declare const scheduleSchema: z.ZodObject<{
    payload: z.ZodObject<{
        items: z.ZodArray<z.ZodObject<{
            text: z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>;
            mediaIds: z.ZodDefault<z.ZodArray<z.ZodString>>;
            poll: z.ZodDefault<z.ZodNullable<z.ZodObject<{
                choices: z.ZodArray<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>>;
                durationMinutes: z.ZodNumber;
            }, z.core.$strip>>>;
        }, z.core.$strip>>;
        replyAudience: z.ZodDefault<z.ZodEnum<{
            EVERYONE: "EVERYONE";
            FOLLOWING: "FOLLOWING";
            MENTIONED: "MENTIONED";
        }>>;
        replyToId: z.ZodDefault<z.ZodNullable<z.ZodString>>;
        quotedPostId: z.ZodDefault<z.ZodNullable<z.ZodString>>;
    }, z.core.$strip>;
    scheduledFor: z.ZodString;
    timezone: z.ZodString;
}, z.core.$strip>;
export declare const profileSchema: z.ZodObject<{
    displayName: z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>;
    bio: z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>;
    location: z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>;
    website: z.ZodPipe<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>, z.ZodTransform<string, string>>;
    avatarMediaId: z.ZodNullable<z.ZodString>;
    bannerMediaId: z.ZodNullable<z.ZodString>;
}, z.core.$strip>;
export declare const listSchema: z.ZodObject<{
    name: z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>;
    description: z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>;
    isPrivate: z.ZodBoolean;
    bannerMediaId: z.ZodDefault<z.ZodNullable<z.ZodString>>;
}, z.core.$strip>;
export declare const momentSchema: z.ZodObject<{
    title: z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>;
    description: z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>;
    coverMediaId: z.ZodDefault<z.ZodNullable<z.ZodString>>;
    postIds: z.ZodDefault<z.ZodArray<z.ZodString>>;
}, z.core.$strip>;
export declare const messageSchema: z.ZodObject<{
    text: z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>;
    mediaIds: z.ZodDefault<z.ZodArray<z.ZodString>>;
    sharedPostId: z.ZodDefault<z.ZodNullable<z.ZodString>>;
    clientKey: z.ZodString;
}, z.core.$strip>;
export declare const altSchema: z.ZodObject<{
    alt: z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>;
}, z.core.$strip>;
export declare const mutedWordSchema: z.ZodObject<{
    phrase: z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>;
    inHome: z.ZodDefault<z.ZodBoolean>;
    inNotifications: z.ZodDefault<z.ZodBoolean>;
    durationHours: z.ZodDefault<z.ZodNullable<z.ZodNumber>>;
}, z.core.$strip>;
export declare const reportSchema: z.ZodObject<{
    targetType: z.ZodEnum<{
        POST: "POST";
        USER: "USER";
        MESSAGE: "MESSAGE";
        LIST: "LIST";
    }>;
    targetId: z.ZodString;
    category: z.ZodEnum<{
        spam: "spam";
        abusive: "abusive";
        harassment: "harassment";
        hateful: "hateful";
        self_harm: "self_harm";
        violent: "violent";
        sensitive_media: "sensitive_media";
        impersonation: "impersonation";
        private_info: "private_info";
        misleading: "misleading";
        not_interested: "not_interested";
    }>;
    details: z.ZodPipe<z.ZodDefault<z.ZodString>, z.ZodTransform<string, string>>;
}, z.core.$strip>;
export declare const preferencesSchema: z.ZodObject<{
    theme: z.ZodOptional<z.ZodEnum<{
        DEFAULT: "DEFAULT";
        DIM: "DIM";
        LIGHTS_OUT: "LIGHTS_OUT";
    }>>;
    accent: z.ZodOptional<z.ZodEnum<{
        brand: "brand";
        yellow: "yellow";
        pink: "pink";
        purple: "purple";
        orange: "orange";
        green: "green";
    }>>;
    fontScale: z.ZodOptional<z.ZodNumber>;
    reducedMotion: z.ZodOptional<z.ZodBoolean>;
    autoplay: z.ZodOptional<z.ZodBoolean>;
    dataSaver: z.ZodOptional<z.ZodBoolean>;
    showSensitiveMedia: z.ZodOptional<z.ZodBoolean>;
    altTextReminder: z.ZodOptional<z.ZodBoolean>;
    timelineMode: z.ZodOptional<z.ZodEnum<{
        home: "home";
        latest: "latest";
    }>>;
    notifyLikes: z.ZodOptional<z.ZodBoolean>;
    notifyReposts: z.ZodOptional<z.ZodBoolean>;
    notifyReplies: z.ZodOptional<z.ZodBoolean>;
    notifyMentions: z.ZodOptional<z.ZodBoolean>;
    notifyFollows: z.ZodOptional<z.ZodBoolean>;
    notifyQuotes: z.ZodOptional<z.ZodBoolean>;
    filterNotFollowing: z.ZodOptional<z.ZodBoolean>;
    filterNoAvatar: z.ZodOptional<z.ZodBoolean>;
    showReadReceipts: z.ZodOptional<z.ZodBoolean>;
    searchHideSensitive: z.ZodOptional<z.ZodBoolean>;
}, z.core.$strip>;
export declare const accountSchema: z.ZodObject<{
    isProtected: z.ZodOptional<z.ZodBoolean>;
    dmPolicy: z.ZodOptional<z.ZodEnum<{
        EVERYONE: "EVERYONE";
        FOLLOWING: "FOLLOWING";
    }>>;
    handle: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
