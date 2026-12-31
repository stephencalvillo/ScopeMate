import { getEmailFrom, sendResendEmail } from "@/lib/email/client";
import { escapeHtml } from "@/lib/email/send-contractor-emails";
import {
  buildProjectReviewDetailUrl,
  buildProjectTabUrl,
  buildReviewUrl,
} from "@/lib/contractor/urls";

const ONCE_NOTE = `<p style="color:#6b6b6b;font-size:14px;">This is the only reminder we'll send about this.</p>`;

export function buildContractorReminderEmail({
  contractorName,
  homeownerName,
  projectTitle,
  reviewToken,
  expiresAt,
  opened,
}: {
  /** Null when all we have is their email address. */
  contractorName: string | null;
  homeownerName: string;
  projectTitle: string;
  reviewToken: string;
  expiresAt: Date;
  opened: boolean;
}) {
  const expiryLabel = expiresAt.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
  const homeowner = `<strong>${escapeHtml(homeownerName)}</strong>`;
  const project = `<strong>${escapeHtml(projectTitle)}</strong>`;

  return {
    subject: opened
      ? `Still interested in ${projectTitle}?`
      : `Reminder: ${homeownerName} shared a project with you`,
    html: `
      <p>Hi${contractorName ? ` ${escapeHtml(contractorName)}` : ""},</p>
      <p>${
        opened
          ? `You opened ${project}, and ${homeowner} hasn't received your estimate yet.`
          : `${homeowner} shared ${project} with you a few days ago and is hoping for your estimate.`
      }</p>
      <p>${
        opened
          ? "You can pick up where you left off."
          : "You can look through the scope, suggest changes and send a price, all from one page."
      }</p>
      <p><a href="${buildReviewUrl(reviewToken)}">${opened ? "Finish your estimate" : "Open the project"}</a></p>
      <p>The link works until ${escapeHtml(expiryLabel)}. If it's not a fit, you can ignore this email.</p>
      ${ONCE_NOTE}
    `,
  };
}

export function buildHomeownerReminderEmail({
  homeownerName,
  projectTitle,
  projectId,
  estimates,
}: {
  homeownerName: string | null;
  projectTitle: string;
  projectId: string;
  estimates: { invitationId: string; contractorName: string }[];
}) {
  const project = `<strong>${escapeHtml(projectTitle)}</strong>`;
  const only = estimates.length === 1 ? estimates[0] : null;
  const url = only
    ? buildProjectReviewDetailUrl(projectId, only.invitationId)
    : buildProjectTabUrl(projectId, "estimates");

  return {
    subject: only
      ? `${only.contractorName} is waiting to hear about ${projectTitle}`
      : `${estimates.length} estimates are waiting for ${projectTitle}`,
    html: `
      <p>Hi${homeownerName ? ` ${escapeHtml(homeownerName)}` : ""},</p>
      <p>${
        only
          ? `<strong>${escapeHtml(only.contractorName)}</strong> sent you an estimate for ${project} and hasn't heard back yet.`
          : `These contractors sent you estimates for ${project} and haven't heard back yet:`
      }</p>
      ${
        only
          ? ""
          : `<ul>${estimates
              .map((estimate) => `<li>${escapeHtml(estimate.contractorName)}</li>`)
              .join("")}</ul>`
      }
      <p>You can accept or decline ${only ? "it" : "each one"}, or take more time if you need it.</p>
      <p><a href="${url}">${only ? "Review the estimate" : "See the estimates"}</a></p>
      ${ONCE_NOTE}
    `,
  };
}

export async function sendReminderEmail(
  to: string,
  email: { subject: string; html: string }
) {
  await sendResendEmail({ from: getEmailFrom(), to, ...email });
}
