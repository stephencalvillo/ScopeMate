import { displayContractorName } from "@/lib/contractor/display-contractor";
import { isShareLinkPlaceholder } from "@/lib/contractor/project-share";
import { isReviewSubmitted } from "@/lib/contractor/review-display";
import {
  describeChange,
  type EstimateChange,
} from "@/lib/estimates/estimate-change";
import {
  formatProposalRange,
  proposalRangeFromLineItems,
} from "@/lib/estimates/money";
import type {
  ContractorInvitationWithReview,
  ScopeSuggestionWithMeta,
} from "@/types";

export type SentScopeRowKind =
  | "sent"
  | "opened"
  | "question"
  | "submitted"
  | "accepted"
  | "change_proposed"
  | "change_approved"
  | "change_declined";
/** "change" leads to the change waiting at the top of the project page. */
export type SentScopeRowAction = "share" | "review" | "change";

export type SentScopeRow = {
  id: string;
  invitationId: string;
  kind: SentScopeRowKind;
  title: string;
  meta: string;
  /** When this happened. Rows are listed newest first by this. */
  occurredAt: string;
  action: SentScopeRowAction;
  invitation: ContractorInvitationWithReview;
  pendingSuggestions: ScopeSuggestionWithMeta[];
};

export type AcceptedEstimateEvent = {
  invitationId: string;
  acceptedAt: string;
};

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function formatMonthDay(date: Date) {
  return `${date.getMonth() + 1}/${date.getDate()}`;
}

function formatWeekdayMonthDay(date: Date) {
  const weekday = date.toLocaleDateString(undefined, { weekday: "long" });
  return `${weekday} ${formatMonthDay(date)}`;
}

function formatRelativeDay(date: Date, now: Date) {
  const diffDays = Math.round(
    (startOfDay(now).getTime() - startOfDay(date).getTime()) / 86_400_000
  );
  const monthDay = formatMonthDay(date);

  if (diffDays === 0) return `today ${monthDay}`;
  if (diffDays === 1) return `yesterday ${monthDay}`;
  return formatWeekdayMonthDay(date);
}

function sentMeta(invitation: ContractorInvitationWithReview, now: Date) {
  const sent = `Sent ${formatWeekdayMonthDay(new Date(invitation.created_at))}`;
  const openedAt = sentScopeOpenedAt(invitation);
  if (openedAt) {
    return `${sent} · Opened ${formatRelativeDay(new Date(openedAt), now)}`;
  }
  return invitation.status === "expired"
    ? `${sent} · Expired before it was opened`
    : `${sent} · Not opened yet`;
}

/** Same timestamp that drives the "Opened …" line. Null means never opened. */
export function sentScopeOpenedAt(invitation: ContractorInvitationWithReview) {
  return invitation.first_accessed_at ?? invitation.last_accessed_at ?? null;
}

function isUnnamedShare(invitation: ContractorInvitationWithReview) {
  if (isShareLinkPlaceholder(invitation)) return true;
  const name = invitation.contractor_name?.trim();
  return !name || name === "Contractor";
}

function latest(dates: (string | null | undefined)[]) {
  return dates.reduce<string | null>(
    (newest, date) =>
      date && (!newest || new Date(date) > new Date(newest)) ? date : newest,
    null
  );
}

/**
 * The project's timeline, newest first. Each thing that happened is its own
 * row, so one contractor can have a sent, a submitted and an accepted row.
 */
export function buildSentScopeRows(
  invitations: ContractorInvitationWithReview[],
  suggestions: ScopeSuggestionWithMeta[],
  now: Date = new Date(),
  accepted: AcceptedEstimateEvent | null = null,
  changes: EstimateChange[] = []
): SentScopeRow[] {
  const pendingByInvitation = new Map<string, ScopeSuggestionWithMeta[]>();

  for (const suggestion of suggestions) {
    if (suggestion.status !== "pending") continue;
    const current = pendingByInvitation.get(suggestion.invitation_id) ?? [];
    current.push(suggestion);
    pendingByInvitation.set(suggestion.invitation_id, current);
  }

  const rows: SentScopeRow[] = [];
  const linkVisitors: ContractorInvitationWithReview[] = [];

  for (const invitation of invitations) {
    const openedAt = sentScopeOpenedAt(invitation);
    // The general share link has a record before anyone uses it. An emailed
    // link was really sent, so it's listed even if it hasn't been opened.
    const emailed = !isShareLinkPlaceholder(invitation);
    if (invitation.status === "revoked" || (!openedAt && !emailed)) continue;

    const pendingSuggestions = pendingByInvitation.get(invitation.id) ?? [];
    const submitted = isReviewSubmitted(invitation);
    const unnamed = isUnnamedShare(invitation);
    const name = !unnamed
      ? displayContractorName(invitation)
      : emailed
        ? invitation.contractor_email
        : "Contractor";

    function addRow(
      kind: SentScopeRowKind,
      occurredAt: string,
      title: string,
      meta: string
    ) {
      rows.push({
        id: `${invitation.id}:${kind}`,
        invitationId: invitation.id,
        kind,
        title,
        meta,
        occurredAt,
        action: kind === "sent" ? "share" : "review",
        invitation,
        pendingSuggestions: kind === "question" ? pendingSuggestions : [],
      });
    }

    if (accepted?.invitationId === invitation.id) {
      addRow(
        "accepted",
        accepted.acceptedAt,
        `You accepted ${name}\u2019s estimate`,
        `Accepted ${formatRelativeDay(new Date(accepted.acceptedAt), now)}`
      );
    }

    for (const change of changes) {
      if (change.invitation_id === invitation.id) {
        rows.push(...buildChangeRows(change, invitation, name, now));
      }
    }

    if (submitted) {
      const submittedAt =
        invitation.review?.submitted_at ?? invitation.updated_at;
      addRow(
        "submitted",
        submittedAt,
        `${name} submitted an estimate`,
        `Submitted ${formatRelativeDay(new Date(submittedAt), now)}`
      );
    }

    if (pendingSuggestions.length > 0) {
      const askedAt =
        latest(pendingSuggestions.map((entry) => entry.created_at)) ??
        openedAt ??
        invitation.created_at;
      addRow(
        "question",
        askedAt,
        `${name} has a question`,
        `Sent ${formatRelativeDay(new Date(askedAt), now)}`
      );
    }

    // Anonymous visitors came through the shared link, so they count toward
    // its single row instead of each getting a "Sent scope" row.
    if (unnamed && !emailed && !invitation.contractor_user_id) {
      linkVisitors.push(invitation);
      continue;
    }

    addRow(
      "sent",
      invitation.created_at,
      unnamed && !emailed ? "Sent scope" : `Sent scope to ${name}`,
      sentMeta(invitation, now)
    );
  }

  const linkRow = buildSharedLinkRow(linkVisitors, now);
  if (linkRow) rows.push(linkRow);

  return rows.sort(
    (a, b) =>
      new Date(b.occurredAt).getTime() - new Date(a.occurredAt).getTime()
  );
}

/** A proposed change and the homeowner's answer are two separate events. */
function buildChangeRows(
  change: EstimateChange,
  invitation: ContractorInvitationWithReview,
  name: string,
  now: Date
): SentScopeRow[] {
  if (change.status === "withdrawn") return [];
  const base = { invitationId: invitation.id, invitation, pendingSuggestions: [] };
  const total = (lines: EstimateChange["line_items"]) => {
    const { minTotal, maxTotal } = proposalRangeFromLineItems(lines);
    return formatProposalRange(minTotal, maxTotal);
  };
  const before = total(change.previous_line_items);
  const after = total(change.line_items);
  const label = describeChange(change).label ?? "a change";
  const rows: SentScopeRow[] = [
    {
      ...base,
      id: `${change.id}:proposed`,
      kind: "change_proposed",
      title: `${name} proposed ${label}`,
      meta: [
        `Proposed ${formatRelativeDay(new Date(change.created_at), now)}`,
        before === after ? `Total stays ${after}` : `${before} to ${after}`,
        change.reason,
      ].join(" · "),
      occurredAt: change.created_at,
      action: change.status === "pending" ? "change" : "review",
    },
  ];

  if (change.status !== "pending" && change.decided_at) {
    const approved = change.status === "approved";
    rows.push({
      ...base,
      id: `${change.id}:decided`,
      kind: approved ? "change_approved" : "change_declined",
      title: `You ${approved ? "approved" : "declined"} ${name}\u2019s change`,
      meta: [
        `${approved ? "Approved" : "Declined"} ${formatRelativeDay(new Date(change.decided_at), now)}`,
        approved ? `Total is ${after}` : `Total stays ${before}`,
        change.homeowner_note,
      ]
        .filter(Boolean)
        .join(" · "),
      occurredAt: change.decided_at,
      action: "review",
    });
  }

  return rows;
}

/** A row made by the visit itself, not by the homeowner sending the scope. */
const VISIT_ROW_WINDOW_MS = 60_000;

function isVisitRow(invitation: ContractorInvitationWithReview) {
  const openedAt = sentScopeOpenedAt(invitation);
  return (
    openedAt != null &&
    new Date(openedAt).getTime() - new Date(invitation.created_at).getTime() <
      VISIT_ROW_WINDOW_MS
  );
}

/**
 * Opening a shared link from several browsers leaves one anonymous record
 * each. They become one row that counts the opens. If none of them is the
 * original send (a contractor who signed in took that one over), the row says
 * the link was opened rather than claiming the scope was sent again.
 */
function buildSharedLinkRow(
  linkVisitors: ContractorInvitationWithReview[],
  now: Date
): SentScopeRow | null {
  if (linkVisitors.length === 0) return null;

  const openedAt = (invitation: ContractorInvitationWithReview) =>
    sentScopeOpenedAt(invitation) ?? invitation.created_at;
  const newest = linkVisitors.reduce((current, invitation) =>
    new Date(openedAt(invitation)) > new Date(openedAt(current))
      ? invitation
      : current
  );
  const lastOpened = formatRelativeDay(new Date(openedAt(newest)), now);
  const count = linkVisitors.length;
  const original = linkVisitors
    .filter((invitation) => !isVisitRow(invitation))
    .sort(
      (a, b) =>
        new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
    )[0];

  const base = {
    id: "shared-link-opens",
    invitationId: newest.id,
    action: "share" as const,
    invitation: newest,
    pendingSuggestions: [],
  };

  if (original) {
    const sent = `Sent ${formatWeekdayMonthDay(new Date(original.created_at))}`;
    return {
      ...base,
      kind: "sent",
      title: "Sent scope",
      meta:
        count === 1
          ? `${sent} · Opened ${lastOpened}`
          : `${sent} · Opened ${count} times, last ${lastOpened}`,
      occurredAt: original.created_at,
    };
  }

  return {
    ...base,
    kind: "opened",
    title: "Shared link opened",
    meta:
      count === 1
        ? `Opened ${lastOpened}`
        : `Opened ${count} times, last ${lastOpened}`,
    occurredAt: openedAt(newest),
  };
}
