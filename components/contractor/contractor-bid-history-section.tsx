"use client";

import { useMemo, useState } from "react";
import { ContractorEmptyState } from "@/components/contractor/contractor-empty-state";
import { ContractorProjectRow } from "@/components/contractor/contractor-project-row";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  bidHistoryOutcomeBadgeVariant,
  bidHistoryOutcomeLabel,
  getBidHistoryOutcome,
  matchesBidHistoryFilter,
  type BidHistoryFilter,
} from "@/lib/contractor/bid-history-display";
import { formatReviewDate } from "@/lib/contractor/review-display";
import { formatProjectLocation } from "@/lib/location/parse";
import type { ContractorReviewListItem } from "@/lib/contractor/review-list-item";
import { cn } from "@/lib/utils";

const FILTERS: Array<{ id: BidHistoryFilter; label: string }> = [
  { id: "all", label: "All" },
  { id: "submitted", label: "Submitted" },
  { id: "declined", label: "Rejected" },
  { id: "closed", label: "Closed" },
];

function bidHistoryMeta(item: ContractorReviewListItem) {
  const submittedAt =
    item.estimate_submitted_at ??
    item.invitation.review?.submitted_at ??
    item.invitation.updated_at;
  const parts = [
    formatProjectLocation(item.project),
    item.proposal_range ? `Estimate ${item.proposal_range}` : null,
    submittedAt ? formatReviewDate(submittedAt) : null,
  ].filter(Boolean);

  return parts.join(" · ");
}

function BidHistoryRow({ item }: { item: ContractorReviewListItem }) {
  const outcome = getBidHistoryOutcome(item);

  return (
    <ContractorProjectRow
      href={`/contractor/bids/${item.invitation.id}`}
      title={item.project.title}
      meta={bidHistoryMeta(item)}
      badge={
        <Badge variant={bidHistoryOutcomeBadgeVariant(outcome)}>
          {bidHistoryOutcomeLabel(outcome)}
        </Badge>
      }
    />
  );
}

export function ContractorBidHistorySection({
  reviews,
}: {
  reviews: ContractorReviewListItem[];
}) {
  const [filter, setFilter] = useState<BidHistoryFilter>("all");
  const filteredReviews = useMemo(
    () => reviews.filter((item) => matchesBidHistoryFilter(item, filter)),
    [filter, reviews]
  );

  if (reviews.length === 0) {
    return (
      <ContractorEmptyState
        title="No past estimates yet"
        description="Past estimates and closed reviews will show up here once you have finished jobs on ScopeBuddy."
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {FILTERS.map((entry) => (
          <Button
            key={entry.id}
            type="button"
            size="sm"
            variant={filter === entry.id ? "secondary" : "ghost"}
            className={cn(
              "h-8 rounded-none px-3 text-xs",
              filter === entry.id && "bg-neutral-900 text-white hover:bg-neutral-800"
            )}
            onClick={() => setFilter(entry.id)}
          >
            {entry.label}
          </Button>
        ))}
      </div>

      {filteredReviews.length === 0 ? (
        <div className="space-y-2">
          <p className="text-sm font-medium text-neutral-900">
            No estimates match this filter
          </p>
          <p className="text-sm text-neutral-900">
            Try another filter to see your past estimates.
          </p>
        </div>
      ) : (
        <div className="-mx-[var(--page-padding-x)] divide-y divide-[var(--blueprint-line)] border-y border-[var(--blueprint-line)]">
          {filteredReviews.map((item) => (
            <BidHistoryRow key={item.invitation.id} item={item} />
          ))}
        </div>
      )}
    </div>
  );
}
