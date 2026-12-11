/** The team inbox for feedback and safety alerts. Override with FEEDBACK_EMAIL. */
export function getTeamInbox() {
  return process.env.FEEDBACK_EMAIL?.trim() || "admin@scopebuddy.ai";
}
