import { getEmailFrom, sendResendEmail } from "@/lib/email/client";

export const FEEDBACK_TYPES = ["feedback", "bug", "suggestion"] as const;
export type FeedbackType = (typeof FEEDBACK_TYPES)[number];

const TYPE_LABELS: Record<FeedbackType, string> = {
  feedback: "Feedback",
  bug: "Bug",
  suggestion: "Feature suggestion",
};

/** Where feedback goes. Override with FEEDBACK_EMAIL. */
function feedbackInbox() {
  return process.env.FEEDBACK_EMAIL?.trim() || "admin@scopebuddy.ai";
}

export async function sendFeedbackEmail({
  type,
  message,
  pageUrl,
  user,
}: {
  type: FeedbackType;
  message: string;
  pageUrl: string | null;
  user: { id: string; email: string; name: string | null; role: string };
}) {
  const label = TYPE_LABELS[type];
  const who = user.name ? `${user.name} (${user.email})` : user.email;
  const preview = message.replace(/\s+/g, " ").slice(0, 60);

  await sendResendEmail({
    from: getEmailFrom(),
    to: feedbackInbox(),
    replyTo: user.email,
    subject: `[${label}] ${preview}${message.length > 60 ? "…" : ""}`,
    text: [
      message,
      "",
      "—",
      `Type: ${label}`,
      `From: ${who}`,
      `Role: ${user.role}`,
      `User ID: ${user.id}`,
      `Page: ${pageUrl ?? "unknown"}`,
    ].join("\n"),
    html: `
      <p style="white-space:pre-wrap;font-size:16px;">${escapeHtml(message)}</p>
      <hr />
      <p style="color:#6b6b6b;font-size:14px;line-height:1.6;">
        <strong>Type:</strong> ${label}<br />
        <strong>From:</strong> ${escapeHtml(who)}<br />
        <strong>Role:</strong> ${escapeHtml(user.role)}<br />
        <strong>User ID:</strong> ${escapeHtml(user.id)}<br />
        <strong>Page:</strong> ${pageUrl ? `<a href="${escapeHtml(pageUrl)}">${escapeHtml(pageUrl)}</a>` : "unknown"}
      </p>
    `,
  });
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
