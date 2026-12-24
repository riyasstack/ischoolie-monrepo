export declare const demoWorkspaceRelations: import("drizzle-orm").Relations<"DemoWorkspace", {
    sessions: import("drizzle-orm").Many<"DemoSession">;
    users: import("drizzle-orm").Many<"User">;
    preferences: import("drizzle-orm").Many<"Preferences">;
    follows: import("drizzle-orm").Many<"Follow">;
    followRequests: import("drizzle-orm").Many<"FollowRequest">;
    blocks: import("drizzle-orm").Many<"Block">;
    mutes: import("drizzle-orm").Many<"Mute">;
    mutedWords: import("drizzle-orm").Many<"MutedWord">;
    posts: import("drizzle-orm").Many<"Post">;
    mentions: import("drizzle-orm").Many<"Mention">;
    likes: import("drizzle-orm").Many<"Like">;
    reposts: import("drizzle-orm").Many<"Repost">;
    media: import("drizzle-orm").Many<"MediaAsset">;
    postMedia: import("drizzle-orm").Many<"PostMedia">;
    polls: import("drizzle-orm").Many<"Poll">;
    pollOptions: import("drizzle-orm").Many<"PollOption">;
    pollVotes: import("drizzle-orm").Many<"PollVote">;
    bookmarks: import("drizzle-orm").Many<"Bookmark">;
    lists: import("drizzle-orm").Many<"List">;
    listMembers: import("drizzle-orm").Many<"ListMember">;
    listSubs: import("drizzle-orm").Many<"ListSubscription">;
    listPins: import("drizzle-orm").Many<"ListPin">;
    topics: import("drizzle-orm").Many<"Topic">;
    topicFollows: import("drizzle-orm").Many<"TopicFollow">;
    moments: import("drizzle-orm").Many<"Moment">;
    momentItems: import("drizzle-orm").Many<"MomentItem">;
    conversations: import("drizzle-orm").Many<"Conversation">;
    participants: import("drizzle-orm").Many<"Participant">;
    messages: import("drizzle-orm").Many<"Message">;
    messageMedia: import("drizzle-orm").Many<"MessageAttachment">;
    messageHidden: import("drizzle-orm").Many<"MessageHidden">;
    messageReactions: import("drizzle-orm").Many<"MessageReaction">;
    notifications: import("drizzle-orm").Many<"Notification">;
    hiddenReplies: import("drizzle-orm").Many<"HiddenReply">;
    conversationMutes: import("drizzle-orm").Many<"ConversationMute">;
    savedSearches: import("drizzle-orm").Many<"SavedSearch">;
    recentSearches: import("drizzle-orm").Many<"RecentSearch">;
    drafts: import("drizzle-orm").Many<"Draft">;
    scheduledPosts: import("drizzle-orm").Many<"ScheduledPost">;
    reports: import("drizzle-orm").Many<"Report">;
    postEvents: import("drizzle-orm").Many<"PostEvent">;
    idempotency: import("drizzle-orm").Many<"IdempotencyRecord">;
    linkPreviews: import("drizzle-orm").Many<"LinkPreview">;
    mediaUploads: import("drizzle-orm").Many<"MediaUpload">;
    platformGrants: import("drizzle-orm").Many<"PlatformGrant">;
    institutions: import("drizzle-orm").Many<"Institution">;
    applications: import("drizzle-orm").Many<"InstitutionApplication">;
    verificationEvents: import("drizzle-orm").Many<"VerificationEvent">;
    privateFiles: import("drizzle-orm").Many<"PrivateFile">;
    memberships: import("drizzle-orm").Many<"InstitutionMembership">;
    roleGrants: import("drizzle-orm").Many<"InstitutionRoleGrant">;
    academicYears: import("drizzle-orm").Many<"AcademicYear">;
    academicTerms: import("drizzle-orm").Many<"AcademicTerm">;
    departments: import("drizzle-orm").Many<"Department">;
    programs: import("drizzle-orm").Many<"AcademicProgram">;
    subjects: import("drizzle-orm").Many<"Subject">;
    classSections: import("drizzle-orm").Many<"ClassSection">;
    teacherAssignments: import("drizzle-orm").Many<"TeacherAssignment">;
    studentRecords: import("drizzle-orm").Many<"StudentRecord">;
    studentEnrollments: import("drizzle-orm").Many<"StudentEnrollment">;
    enrollmentClaims: import("drizzle-orm").Many<"EnrollmentClaim">;
    guardianLinks: import("drizzle-orm").Many<"GuardianLink">;
    consentEvents: import("drizzle-orm").Many<"ConsentEvent">;
    announcements: import("drizzle-orm").Many<"InstitutionAnnouncement">;
    classResources: import("drizzle-orm").Many<"ClassResource">;
    auditEvents: import("drizzle-orm").Many<"AuditEvent">;
    appSessions: import("drizzle-orm").Many<"AppSession">;
}>;
export declare const demoSessionRelations: import("drizzle-orm").Relations<"DemoSession", {
    workspace: import("drizzle-orm").One<"DemoWorkspace", true>;
    actor: import("drizzle-orm").One<"User", true>;
}>;
export declare const userRelations: import("drizzle-orm").Relations<"User", {
    workspace: import("drizzle-orm").One<"DemoWorkspace", true>;
    sessions: import("drizzle-orm").Many<"DemoSession">;
    preferences: import("drizzle-orm").One<"Preferences", true>;
    posts: import("drizzle-orm").Many<"Post">;
    following: import("drizzle-orm").Many<"Follow">;
    followers: import("drizzle-orm").Many<"Follow">;
    sentRequests: import("drizzle-orm").Many<"FollowRequest">;
    receivedRequests: import("drizzle-orm").Many<"FollowRequest">;
    blocking: import("drizzle-orm").Many<"Block">;
    blockedBy: import("drizzle-orm").Many<"Block">;
    muting: import("drizzle-orm").Many<"Mute">;
    mutedBy: import("drizzle-orm").Many<"Mute">;
    mutedWords: import("drizzle-orm").Many<"MutedWord">;
    mentions: import("drizzle-orm").Many<"Mention">;
    likes: import("drizzle-orm").Many<"Like">;
    reposts: import("drizzle-orm").Many<"Repost">;
    media: import("drizzle-orm").Many<"MediaAsset">;
    pollVotes: import("drizzle-orm").Many<"PollVote">;
    bookmarks: import("drizzle-orm").Many<"Bookmark">;
    ownedLists: import("drizzle-orm").Many<"List">;
    listMemberships: import("drizzle-orm").Many<"ListMember">;
    listSubscriptions: import("drizzle-orm").Many<"ListSubscription">;
    listPins: import("drizzle-orm").Many<"ListPin">;
    topicFollows: import("drizzle-orm").Many<"TopicFollow">;
    moments: import("drizzle-orm").Many<"Moment">;
    participants: import("drizzle-orm").Many<"Participant">;
    messages: import("drizzle-orm").Many<"Message">;
    messageHidden: import("drizzle-orm").Many<"MessageHidden">;
    messageReactions: import("drizzle-orm").Many<"MessageReaction">;
    notifications: import("drizzle-orm").Many<"Notification">;
    actedNotifications: import("drizzle-orm").Many<"Notification">;
    hiddenReplies: import("drizzle-orm").Many<"HiddenReply">;
    conversationMutes: import("drizzle-orm").Many<"ConversationMute">;
    savedSearches: import("drizzle-orm").Many<"SavedSearch">;
    recentSearches: import("drizzle-orm").Many<"RecentSearch">;
    drafts: import("drizzle-orm").Many<"Draft">;
    scheduledPosts: import("drizzle-orm").Many<"ScheduledPost">;
    reports: import("drizzle-orm").Many<"Report">;
    createdConversations: import("drizzle-orm").Many<"Conversation">;
    postEvents: import("drizzle-orm").Many<"PostEvent">;
    authIdentity: import("drizzle-orm").One<"AuthIdentity", true>;
    mediaUploads: import("drizzle-orm").Many<"MediaUpload">;
    appSessions: import("drizzle-orm").Many<"AppSession">;
    platformGrant: import("drizzle-orm").One<"PlatformGrant", true>;
    institutionApplications: import("drizzle-orm").Many<"InstitutionApplication">;
    institutionMemberships: import("drizzle-orm").Many<"InstitutionMembership">;
    studentRecords: import("drizzle-orm").Many<"StudentRecord">;
    enrollmentClaims: import("drizzle-orm").Many<"EnrollmentClaim">;
    guardianLinks: import("drizzle-orm").Many<"GuardianLink">;
    officialInstitution: import("drizzle-orm").One<"Institution", true>;
}>;
export declare const preferencesRelations: import("drizzle-orm").Relations<"Preferences", {
    workspace: import("drizzle-orm").One<"DemoWorkspace", true>;
    user: import("drizzle-orm").One<"User", true>;
}>;
export declare const followRelations: import("drizzle-orm").Relations<"Follow", {
    workspace: import("drizzle-orm").One<"DemoWorkspace", true>;
    follower: import("drizzle-orm").One<"User", true>;
    followee: import("drizzle-orm").One<"User", true>;
}>;
export declare const followRequestRelations: import("drizzle-orm").Relations<"FollowRequest", {
    workspace: import("drizzle-orm").One<"DemoWorkspace", true>;
    requester: import("drizzle-orm").One<"User", true>;
    target: import("drizzle-orm").One<"User", true>;
}>;
export declare const blockRelations: import("drizzle-orm").Relations<"Block", {
    workspace: import("drizzle-orm").One<"DemoWorkspace", true>;
    blocker: import("drizzle-orm").One<"User", true>;
    blocked: import("drizzle-orm").One<"User", true>;
}>;
export declare const muteRelations: import("drizzle-orm").Relations<"Mute", {
    workspace: import("drizzle-orm").One<"DemoWorkspace", true>;
    muter: import("drizzle-orm").One<"User", true>;
    muted: import("drizzle-orm").One<"User", true>;
}>;
export declare const mutedWordRelations: import("drizzle-orm").Relations<"MutedWord", {
    workspace: import("drizzle-orm").One<"DemoWorkspace", true>;
    user: import("drizzle-orm").One<"User", true>;
}>;
export declare const postRelations: import("drizzle-orm").Relations<"Post", {
    workspace: import("drizzle-orm").One<"DemoWorkspace", true>;
    author: import("drizzle-orm").One<"User", true>;
    replyTo: import("drizzle-orm").One<"Post", false>;
    replies: import("drizzle-orm").Many<"Post">;
    quotedPost: import("drizzle-orm").One<"Post", false>;
    quotes: import("drizzle-orm").Many<"Post">;
    mentions: import("drizzle-orm").Many<"Mention">;
    likes: import("drizzle-orm").Many<"Like">;
    reposts: import("drizzle-orm").Many<"Repost">;
    media: import("drizzle-orm").Many<"PostMedia">;
    poll: import("drizzle-orm").One<"Poll", true>;
    bookmarks: import("drizzle-orm").Many<"Bookmark">;
    momentItems: import("drizzle-orm").Many<"MomentItem">;
    notifications: import("drizzle-orm").Many<"Notification">;
    hiddenReply: import("drizzle-orm").One<"HiddenReply", true>;
    conversationMutes: import("drizzle-orm").Many<"ConversationMute">;
    events: import("drizzle-orm").Many<"PostEvent">;
    sharedInMessages: import("drizzle-orm").Many<"Message">;
}>;
export declare const mentionRelations: import("drizzle-orm").Relations<"Mention", {
    workspace: import("drizzle-orm").One<"DemoWorkspace", true>;
    post: import("drizzle-orm").One<"Post", true>;
    user: import("drizzle-orm").One<"User", true>;
}>;
export declare const likeRelations: import("drizzle-orm").Relations<"Like", {
    workspace: import("drizzle-orm").One<"DemoWorkspace", true>;
    user: import("drizzle-orm").One<"User", true>;
    post: import("drizzle-orm").One<"Post", true>;
}>;
export declare const repostRelations: import("drizzle-orm").Relations<"Repost", {
    workspace: import("drizzle-orm").One<"DemoWorkspace", true>;
    user: import("drizzle-orm").One<"User", true>;
    post: import("drizzle-orm").One<"Post", true>;
}>;
export declare const mediaAssetRelations: import("drizzle-orm").Relations<"MediaAsset", {
    workspace: import("drizzle-orm").One<"DemoWorkspace", true>;
    owner: import("drizzle-orm").One<"User", true>;
    postLinks: import("drizzle-orm").Many<"PostMedia">;
    messageLinks: import("drizzle-orm").Many<"MessageAttachment">;
}>;
export declare const postMediaRelations: import("drizzle-orm").Relations<"PostMedia", {
    workspace: import("drizzle-orm").One<"DemoWorkspace", true>;
    post: import("drizzle-orm").One<"Post", true>;
    media: import("drizzle-orm").One<"MediaAsset", true>;
}>;
export declare const pollRelations: import("drizzle-orm").Relations<"Poll", {
    workspace: import("drizzle-orm").One<"DemoWorkspace", true>;
    post: import("drizzle-orm").One<"Post", true>;
    options: import("drizzle-orm").Many<"PollOption">;
    votes: import("drizzle-orm").Many<"PollVote">;
}>;
export declare const pollOptionRelations: import("drizzle-orm").Relations<"PollOption", {
    workspace: import("drizzle-orm").One<"DemoWorkspace", true>;
    poll: import("drizzle-orm").One<"Poll", true>;
    votes: import("drizzle-orm").Many<"PollVote">;
}>;
export declare const pollVoteRelations: import("drizzle-orm").Relations<"PollVote", {
    workspace: import("drizzle-orm").One<"DemoWorkspace", true>;
    poll: import("drizzle-orm").One<"Poll", true>;
    user: import("drizzle-orm").One<"User", true>;
    option: import("drizzle-orm").One<"PollOption", true>;
}>;
export declare const bookmarkRelations: import("drizzle-orm").Relations<"Bookmark", {
    workspace: import("drizzle-orm").One<"DemoWorkspace", true>;
    user: import("drizzle-orm").One<"User", true>;
    post: import("drizzle-orm").One<"Post", true>;
}>;
export declare const listRelations: import("drizzle-orm").Relations<"List", {
    workspace: import("drizzle-orm").One<"DemoWorkspace", true>;
    owner: import("drizzle-orm").One<"User", true>;
    members: import("drizzle-orm").Many<"ListMember">;
    subscriptions: import("drizzle-orm").Many<"ListSubscription">;
    pins: import("drizzle-orm").Many<"ListPin">;
}>;
export declare const listMemberRelations: import("drizzle-orm").Relations<"ListMember", {
    workspace: import("drizzle-orm").One<"DemoWorkspace", true>;
    list: import("drizzle-orm").One<"List", true>;
    user: import("drizzle-orm").One<"User", true>;
}>;
export declare const listSubscriptionRelations: import("drizzle-orm").Relations<"ListSubscription", {
    workspace: import("drizzle-orm").One<"DemoWorkspace", true>;
    list: import("drizzle-orm").One<"List", true>;
    user: import("drizzle-orm").One<"User", true>;
}>;
export declare const listPinRelations: import("drizzle-orm").Relations<"ListPin", {
    workspace: import("drizzle-orm").One<"DemoWorkspace", true>;
    list: import("drizzle-orm").One<"List", true>;
    user: import("drizzle-orm").One<"User", true>;
}>;
export declare const topicRelations: import("drizzle-orm").Relations<"Topic", {
    workspace: import("drizzle-orm").One<"DemoWorkspace", true>;
    follows: import("drizzle-orm").Many<"TopicFollow">;
}>;
export declare const topicFollowRelations: import("drizzle-orm").Relations<"TopicFollow", {
    workspace: import("drizzle-orm").One<"DemoWorkspace", true>;
    topic: import("drizzle-orm").One<"Topic", true>;
    user: import("drizzle-orm").One<"User", true>;
}>;
export declare const momentRelations: import("drizzle-orm").Relations<"Moment", {
    workspace: import("drizzle-orm").One<"DemoWorkspace", true>;
    owner: import("drizzle-orm").One<"User", true>;
    items: import("drizzle-orm").Many<"MomentItem">;
}>;
export declare const momentItemRelations: import("drizzle-orm").Relations<"MomentItem", {
    workspace: import("drizzle-orm").One<"DemoWorkspace", true>;
    moment: import("drizzle-orm").One<"Moment", true>;
    post: import("drizzle-orm").One<"Post", true>;
}>;
export declare const conversationRelations: import("drizzle-orm").Relations<"Conversation", {
    workspace: import("drizzle-orm").One<"DemoWorkspace", true>;
    createdBy: import("drizzle-orm").One<"User", true>;
    participants: import("drizzle-orm").Many<"Participant">;
    messages: import("drizzle-orm").Many<"Message">;
}>;
export declare const participantRelations: import("drizzle-orm").Relations<"Participant", {
    workspace: import("drizzle-orm").One<"DemoWorkspace", true>;
    conversation: import("drizzle-orm").One<"Conversation", true>;
    user: import("drizzle-orm").One<"User", true>;
}>;
export declare const messageRelations: import("drizzle-orm").Relations<"Message", {
    workspace: import("drizzle-orm").One<"DemoWorkspace", true>;
    conversation: import("drizzle-orm").One<"Conversation", true>;
    sender: import("drizzle-orm").One<"User", true>;
    sharedPost: import("drizzle-orm").One<"Post", false>;
    attachments: import("drizzle-orm").Many<"MessageAttachment">;
    hiddenFor: import("drizzle-orm").Many<"MessageHidden">;
    reactions: import("drizzle-orm").Many<"MessageReaction">;
}>;
export declare const messageAttachmentRelations: import("drizzle-orm").Relations<"MessageAttachment", {
    workspace: import("drizzle-orm").One<"DemoWorkspace", true>;
    message: import("drizzle-orm").One<"Message", true>;
    media: import("drizzle-orm").One<"MediaAsset", true>;
}>;
export declare const messageHiddenRelations: import("drizzle-orm").Relations<"MessageHidden", {
    workspace: import("drizzle-orm").One<"DemoWorkspace", true>;
    message: import("drizzle-orm").One<"Message", true>;
    user: import("drizzle-orm").One<"User", true>;
}>;
export declare const messageReactionRelations: import("drizzle-orm").Relations<"MessageReaction", {
    workspace: import("drizzle-orm").One<"DemoWorkspace", true>;
    message: import("drizzle-orm").One<"Message", true>;
    user: import("drizzle-orm").One<"User", true>;
}>;
export declare const notificationRelations: import("drizzle-orm").Relations<"Notification", {
    workspace: import("drizzle-orm").One<"DemoWorkspace", true>;
    recipient: import("drizzle-orm").One<"User", true>;
    actor: import("drizzle-orm").One<"User", true>;
    post: import("drizzle-orm").One<"Post", false>;
}>;
export declare const hiddenReplyRelations: import("drizzle-orm").Relations<"HiddenReply", {
    workspace: import("drizzle-orm").One<"DemoWorkspace", true>;
    post: import("drizzle-orm").One<"Post", true>;
    hiddenBy: import("drizzle-orm").One<"User", true>;
}>;
export declare const conversationMuteRelations: import("drizzle-orm").Relations<"ConversationMute", {
    workspace: import("drizzle-orm").One<"DemoWorkspace", true>;
    user: import("drizzle-orm").One<"User", true>;
    rootPost: import("drizzle-orm").One<"Post", true>;
}>;
export declare const savedSearchRelations: import("drizzle-orm").Relations<"SavedSearch", {
    workspace: import("drizzle-orm").One<"DemoWorkspace", true>;
    user: import("drizzle-orm").One<"User", true>;
}>;
export declare const recentSearchRelations: import("drizzle-orm").Relations<"RecentSearch", {
    workspace: import("drizzle-orm").One<"DemoWorkspace", true>;
    user: import("drizzle-orm").One<"User", true>;
}>;
export declare const draftRelations: import("drizzle-orm").Relations<"Draft", {
    workspace: import("drizzle-orm").One<"DemoWorkspace", true>;
    user: import("drizzle-orm").One<"User", true>;
}>;
export declare const scheduledPostRelations: import("drizzle-orm").Relations<"ScheduledPost", {
    workspace: import("drizzle-orm").One<"DemoWorkspace", true>;
    user: import("drizzle-orm").One<"User", true>;
}>;
export declare const reportRelations: import("drizzle-orm").Relations<"Report", {
    workspace: import("drizzle-orm").One<"DemoWorkspace", true>;
    reporter: import("drizzle-orm").One<"User", true>;
}>;
export declare const postEventRelations: import("drizzle-orm").Relations<"PostEvent", {
    workspace: import("drizzle-orm").One<"DemoWorkspace", true>;
    post: import("drizzle-orm").One<"Post", true>;
    actor: import("drizzle-orm").One<"User", true>;
}>;
export declare const idempotencyRecordRelations: import("drizzle-orm").Relations<"IdempotencyRecord", {
    workspace: import("drizzle-orm").One<"DemoWorkspace", true>;
}>;
export declare const linkPreviewRelations: import("drizzle-orm").Relations<"LinkPreview", {
    workspace: import("drizzle-orm").One<"DemoWorkspace", true>;
}>;
export declare const authIdentityRelations: import("drizzle-orm").Relations<"AuthIdentity", {
    user: import("drizzle-orm").One<"User", true>;
}>;
export declare const appSessionRelations: import("drizzle-orm").Relations<"AppSession", {
    workspace: import("drizzle-orm").One<"DemoWorkspace", true>;
    user: import("drizzle-orm").One<"User", true>;
}>;
export declare const mediaUploadRelations: import("drizzle-orm").Relations<"MediaUpload", {
    workspace: import("drizzle-orm").One<"DemoWorkspace", true>;
    owner: import("drizzle-orm").One<"User", true>;
}>;
export declare const platformGrantRelations: import("drizzle-orm").Relations<"PlatformGrant", {
    workspace: import("drizzle-orm").One<"DemoWorkspace", true>;
    user: import("drizzle-orm").One<"User", true>;
}>;
export declare const institutionRelations: import("drizzle-orm").Relations<"Institution", {
    workspace: import("drizzle-orm").One<"DemoWorkspace", true>;
    officialUser: import("drizzle-orm").One<"User", false>;
    applications: import("drizzle-orm").Many<"InstitutionApplication">;
    verificationEvents: import("drizzle-orm").Many<"VerificationEvent">;
    memberships: import("drizzle-orm").Many<"InstitutionMembership">;
    roleGrants: import("drizzle-orm").Many<"InstitutionRoleGrant">;
    academicYears: import("drizzle-orm").Many<"AcademicYear">;
    academicTerms: import("drizzle-orm").Many<"AcademicTerm">;
    departments: import("drizzle-orm").Many<"Department">;
    programs: import("drizzle-orm").Many<"AcademicProgram">;
    subjects: import("drizzle-orm").Many<"Subject">;
    classes: import("drizzle-orm").Many<"ClassSection">;
    assignments: import("drizzle-orm").Many<"TeacherAssignment">;
    students: import("drizzle-orm").Many<"StudentRecord">;
    enrollments: import("drizzle-orm").Many<"StudentEnrollment">;
    claims: import("drizzle-orm").Many<"EnrollmentClaim">;
    guardianLinks: import("drizzle-orm").Many<"GuardianLink">;
    consentEvents: import("drizzle-orm").Many<"ConsentEvent">;
    announcements: import("drizzle-orm").Many<"InstitutionAnnouncement">;
    resources: import("drizzle-orm").Many<"ClassResource">;
}>;
export declare const institutionApplicationRelations: import("drizzle-orm").Relations<"InstitutionApplication", {
    workspace: import("drizzle-orm").One<"DemoWorkspace", true>;
    applicant: import("drizzle-orm").One<"User", true>;
    institution: import("drizzle-orm").One<"Institution", false>;
    events: import("drizzle-orm").Many<"VerificationEvent">;
    files: import("drizzle-orm").Many<"PrivateFile">;
}>;
export declare const verificationEventRelations: import("drizzle-orm").Relations<"VerificationEvent", {
    workspace: import("drizzle-orm").One<"DemoWorkspace", true>;
    application: import("drizzle-orm").One<"InstitutionApplication", false>;
    institution: import("drizzle-orm").One<"Institution", false>;
}>;
export declare const privateFileRelations: import("drizzle-orm").Relations<"PrivateFile", {
    workspace: import("drizzle-orm").One<"DemoWorkspace", true>;
    application: import("drizzle-orm").One<"InstitutionApplication", false>;
    guardianLink: import("drizzle-orm").One<"GuardianLink", false>;
    resource: import("drizzle-orm").One<"ClassResource", false>;
}>;
export declare const institutionMembershipRelations: import("drizzle-orm").Relations<"InstitutionMembership", {
    workspace: import("drizzle-orm").One<"DemoWorkspace", true>;
    institution: import("drizzle-orm").One<"Institution", true>;
    user: import("drizzle-orm").One<"User", true>;
    roles: import("drizzle-orm").Many<"InstitutionRoleGrant">;
    assignments: import("drizzle-orm").Many<"TeacherAssignment">;
}>;
export declare const institutionRoleGrantRelations: import("drizzle-orm").Relations<"InstitutionRoleGrant", {
    workspace: import("drizzle-orm").One<"DemoWorkspace", true>;
    institution: import("drizzle-orm").One<"Institution", true>;
    membership: import("drizzle-orm").One<"InstitutionMembership", true>;
}>;
export declare const academicYearRelations: import("drizzle-orm").Relations<"AcademicYear", {
    workspace: import("drizzle-orm").One<"DemoWorkspace", true>;
    institution: import("drizzle-orm").One<"Institution", true>;
    terms: import("drizzle-orm").Many<"AcademicTerm">;
    classes: import("drizzle-orm").Many<"ClassSection">;
}>;
export declare const academicTermRelations: import("drizzle-orm").Relations<"AcademicTerm", {
    workspace: import("drizzle-orm").One<"DemoWorkspace", true>;
    institution: import("drizzle-orm").One<"Institution", true>;
    year: import("drizzle-orm").One<"AcademicYear", true>;
}>;
export declare const departmentRelations: import("drizzle-orm").Relations<"Department", {
    workspace: import("drizzle-orm").One<"DemoWorkspace", true>;
    institution: import("drizzle-orm").One<"Institution", true>;
    programs: import("drizzle-orm").Many<"AcademicProgram">;
    subjects: import("drizzle-orm").Many<"Subject">;
}>;
export declare const academicProgramRelations: import("drizzle-orm").Relations<"AcademicProgram", {
    workspace: import("drizzle-orm").One<"DemoWorkspace", true>;
    institution: import("drizzle-orm").One<"Institution", true>;
    department: import("drizzle-orm").One<"Department", false>;
    classes: import("drizzle-orm").Many<"ClassSection">;
}>;
export declare const subjectRelations: import("drizzle-orm").Relations<"Subject", {
    workspace: import("drizzle-orm").One<"DemoWorkspace", true>;
    institution: import("drizzle-orm").One<"Institution", true>;
    department: import("drizzle-orm").One<"Department", false>;
    assignments: import("drizzle-orm").Many<"TeacherAssignment">;
    resources: import("drizzle-orm").Many<"ClassResource">;
}>;
export declare const classSectionRelations: import("drizzle-orm").Relations<"ClassSection", {
    workspace: import("drizzle-orm").One<"DemoWorkspace", true>;
    institution: import("drizzle-orm").One<"Institution", true>;
    year: import("drizzle-orm").One<"AcademicYear", true>;
    program: import("drizzle-orm").One<"AcademicProgram", false>;
    assignments: import("drizzle-orm").Many<"TeacherAssignment">;
    enrollments: import("drizzle-orm").Many<"StudentEnrollment">;
    claims: import("drizzle-orm").Many<"EnrollmentClaim">;
    announcements: import("drizzle-orm").Many<"InstitutionAnnouncement">;
    resources: import("drizzle-orm").Many<"ClassResource">;
}>;
export declare const teacherAssignmentRelations: import("drizzle-orm").Relations<"TeacherAssignment", {
    workspace: import("drizzle-orm").One<"DemoWorkspace", true>;
    institution: import("drizzle-orm").One<"Institution", true>;
    class: import("drizzle-orm").One<"ClassSection", true>;
    membership: import("drizzle-orm").One<"InstitutionMembership", true>;
    subject: import("drizzle-orm").One<"Subject", false>;
}>;
export declare const studentRecordRelations: import("drizzle-orm").Relations<"StudentRecord", {
    workspace: import("drizzle-orm").One<"DemoWorkspace", true>;
    institution: import("drizzle-orm").One<"Institution", true>;
    user: import("drizzle-orm").One<"User", false>;
    enrollments: import("drizzle-orm").Many<"StudentEnrollment">;
    claims: import("drizzle-orm").Many<"EnrollmentClaim">;
    guardians: import("drizzle-orm").Many<"GuardianLink">;
}>;
export declare const studentEnrollmentRelations: import("drizzle-orm").Relations<"StudentEnrollment", {
    workspace: import("drizzle-orm").One<"DemoWorkspace", true>;
    institution: import("drizzle-orm").One<"Institution", true>;
    student: import("drizzle-orm").One<"StudentRecord", true>;
    class: import("drizzle-orm").One<"ClassSection", true>;
}>;
export declare const enrollmentClaimRelations: import("drizzle-orm").Relations<"EnrollmentClaim", {
    workspace: import("drizzle-orm").One<"DemoWorkspace", true>;
    institution: import("drizzle-orm").One<"Institution", true>;
    user: import("drizzle-orm").One<"User", true>;
    class: import("drizzle-orm").One<"ClassSection", false>;
    student: import("drizzle-orm").One<"StudentRecord", false>;
}>;
export declare const guardianLinkRelations: import("drizzle-orm").Relations<"GuardianLink", {
    workspace: import("drizzle-orm").One<"DemoWorkspace", true>;
    institution: import("drizzle-orm").One<"Institution", true>;
    student: import("drizzle-orm").One<"StudentRecord", true>;
    guardian: import("drizzle-orm").One<"User", false>;
    files: import("drizzle-orm").Many<"PrivateFile">;
    consents: import("drizzle-orm").Many<"ConsentEvent">;
}>;
export declare const consentEventRelations: import("drizzle-orm").Relations<"ConsentEvent", {
    workspace: import("drizzle-orm").One<"DemoWorkspace", true>;
    institution: import("drizzle-orm").One<"Institution", true>;
    guardianLink: import("drizzle-orm").One<"GuardianLink", true>;
}>;
export declare const institutionAnnouncementRelations: import("drizzle-orm").Relations<"InstitutionAnnouncement", {
    workspace: import("drizzle-orm").One<"DemoWorkspace", true>;
    institution: import("drizzle-orm").One<"Institution", true>;
    class: import("drizzle-orm").One<"ClassSection", false>;
}>;
export declare const classResourceRelations: import("drizzle-orm").Relations<"ClassResource", {
    workspace: import("drizzle-orm").One<"DemoWorkspace", true>;
    institution: import("drizzle-orm").One<"Institution", true>;
    class: import("drizzle-orm").One<"ClassSection", true>;
    subject: import("drizzle-orm").One<"Subject", false>;
    file: import("drizzle-orm").One<"PrivateFile", true>;
}>;
export declare const auditEventRelations: import("drizzle-orm").Relations<"AuditEvent", {
    workspace: import("drizzle-orm").One<"DemoWorkspace", true>;
}>;
