export const INVITATION_EXPIRY_DAYS = 30;

export const REVIEW_SESSION_COOKIE = "scopemate_review_session";

/**
 * Random id for each browser that opens a share link, set in proxy.ts. Keeps
 * a visitor on one review row across reloads and devices' repeat visits.
 */
export const REVIEW_VIEWER_COOKIE = "scopemate_review_viewer";
export const REVIEW_VIEWER_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 365;
