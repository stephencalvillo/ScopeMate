"use client";

import { ContractorEmptyState } from "@/components/contractor/contractor-empty-state";
import { ContractorProjectRow } from "@/components/contractor/contractor-project-row";
import { Badge } from "@/components/ui/badge";
import { formatReviewDate } from "@/lib/contractor/review-display";
import { formatProjectLocation } from "@/lib/location/parse";
import type { ContractorReviewListItem } from "@/lib/contractor/profile";
import { CONTRACTOR_INVITATION_STATUS_LABELS } from "@/types";

function reviewStatusBadge(item: ContractorReviewListItem) {
  if (item.is_selected_proposal) {
    return <Badge variant="success">Estimate accepted</Badge>;
  }

  if (
    item.estimate_status === "declined" &&
    item.invitation.status !== "closed_out"
  ) {
    return <Badge variant="secondary">Rejected</Badge>;
  }

  if (item.estimate_status === "declined" || item.invitation.status === "closed_out") {
    return <Badge variant="secondary">Not selected</Badge>;
  }

  if (item.invitation.review?.status === "submitted" || item.invitation.status === "submitted") {
    return <Badge variant="info">Review submitted</Badge>;
  }

  if (item.invitation.status === "in_review") {
    return <Badge variant="pending">In progress</Badge>;
  }

  return (
    <Badge variant="secondary">
      {CONTRACTOR_INVITATION_STATUS_LABELS[item.invitation.status]}
    </Badge>
  );
}

function reviewMeta(item: ContractorReviewListItem) {
  const submittedAt =
    item.invitation.review?.submitted_at ?? item.invitation.updated_at;
  const parts = [
    formatProjectLocation(item.project),
    item.proposal_range ? `Estimate ${item.proposal_range}` : null,
    submittedAt ? `Updated ${formatReviewDate(submittedAt)}` : null,
  ].filter(Boolean);

  return parts.join(" · ");
}

export function ContractorReviewsList({
  reviews,
  emptyState = "in-review",
}: {
  reviews: ContractorReviewListItem[];
  emptyState?: "in-review" | "all";
}) {
  if (reviews.length === 0) {
    if (emptyState === "in-review") {
      return (
        <ContractorEmptyState
          title="Nothing in review"
          description="Projects you are reviewing or waiting on will show up here."
        />
      );
    }

    return (
      <div className="space-y-2">
        <p className="text-sm font-medium text-neutral-900">No reviews yet</p>
        <p className="text-sm text-neutral-900">
          When a homeowner invites you to review a project, it will show up here.
          You can still open review links from email while you wait.
        </p>
      </div>
    );
  }

  return (
    // The line under the tabs doubles as the top one.
    <div className="-mx-[var(--page-padding-x)] -mt-6 divide-y divide-[var(--blueprint-line)] border-b border-[var(--blueprint-line)]">
      {reviews.map((item) => (
        <ContractorProjectRow
          key={item.invitation.id}
          href={item.review_url}
          title={item.project.title}
          meta={reviewMeta(item)}
          badge={reviewStatusBadge(item)}
        />
      ))}
    </div>
  );
}
