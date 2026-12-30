"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "@clerk/nextjs";
import { ChevronRight, Loader2 } from "lucide-react";
import { SectionSurface } from "@/components/layout/page-section";
import { Badge } from "@/components/ui/badge";
import { authenticatedFetch } from "@/lib/auth/authenticated-fetch-client";
import { displayContractorName } from "@/lib/contractor/display-contractor";
import {
  formatReviewDate,
  isReviewSubmitted,
} from "@/lib/contractor/review-display";
import type { ReviewedScopeSummary } from "@/lib/contractor/reviewed-scopes";
import { PROPOSAL_DISCLAIMER, formatProposalRange } from "@/lib/estimates/money";
import { useHydrated } from "@/lib/navigation/use-hydrated";
import { cn } from "@/lib/utils";

function hasEstimate(scope: ReviewedScopeSummary) {
  return (
    isReviewSubmitted(scope.invitation) && (scope.proposal_max_total ?? 0) > 0
  );
}

export function countEstimates(scopes: ReviewedScopeSummary[]) {
  return scopes.filter(hasEstimate).length;
}

/**
 * Contractors who have submitted, lowest price first, then any who submitted
 * without a price. Someone who was only sent the link isn't an estimate yet.
 */
function listEstimates(scopes: ReviewedScopeSummary[]) {
  const submitted = scopes.filter((scope) =>
    isReviewSubmitted(scope.invitation)
  );
  return submitted.sort((a, b) => {
    if (hasEstimate(a) !== hasEstimate(b)) return hasEstimate(a) ? -1 : 1;
    return (a.proposal_min_total ?? 0) - (b.proposal_min_total ?? 0);
  });
}

function EstimateBadge({ scope }: { scope: ReviewedScopeSummary }) {
  if (scope.is_selected_proposal) {
    return <Badge variant="success">Accepted</Badge>;
  }
  if (scope.estimate_status === "declined") {
    return (
      <Badge variant="secondary">
        {scope.invitation.status === "closed_out" ? "Not selected" : "Rejected"}
      </Badge>
    );
  }
  return null;
}

function EstimateRow({
  scope,
  href,
}: {
  scope: ReviewedScopeSummary;
  href: string;
}) {
  const { invitation } = scope;
  const priced = hasEstimate(scope);
  const submittedLabel = formatReviewDate(invitation.review?.submitted_at);
  const pending = scope.pending_suggestion_count;
  const meta = [
    invitation.contractor_company?.trim() || null,
    isReviewSubmitted(invitation) && submittedLabel
      ? `Submitted ${submittedLabel}`
      : null,
    pending > 0
      ? `${pending} open suggestion${pending === 1 ? "" : "s"}`
      : null,
  ].filter(Boolean);

  return (
    <Link
      href={href}
      className="flex items-center gap-3 px-[var(--page-padding-x)] py-4 transition-colors hover:bg-neutral-50/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--ring)]"
    >
      <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm font-semibold text-neutral-900">
              {displayContractorName(invitation)}
            </p>
            <EstimateBadge scope={scope} />
          </div>
          {meta.length > 0 ? (
            <p className="text-sm text-neutral-900">{meta.join(" · ")}</p>
          ) : null}
        </div>
        {priced ? (
          <p className="shrink-0 font-display text-xl tracking-tight text-neutral-900">
            {formatProposalRange(
              scope.proposal_min_total ?? 0,
              scope.proposal_max_total ?? 0
            )}
          </p>
        ) : (
          <p className="shrink-0 text-sm text-neutral-900">No price yet</p>
        )}
      </div>
      <ChevronRight className="h-4 w-4 shrink-0 text-neutral-900" aria-hidden />
    </Link>
  );
}

export function OwnerEstimatesSection({
  projectId,
  refreshKey = 0,
  previewApiBase,
  reviewBasePath,
  onCountChange,
  initialScopes,
}: {
  projectId: string;
  refreshKey?: number;
  previewApiBase?: string;
  reviewBasePath?: string;
  onCountChange: (count: number) => void;
  /** Loaded with the page; without it this fetches its own. */
  initialScopes?: ReviewedScopeSummary[];
}) {
  const { getToken, isLoaded, isSignedIn } = useAuth();
  const hydrated = useHydrated();
  const [loadedScopes, setScopes] = useState<ReviewedScopeSummary[]>(
    initialScopes ?? []
  );
  const scopes = useMemo(() => listEstimates(loadedScopes), [loadedScopes]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    initialScopes ? "ready" : "loading"
  );

  const load = useCallback(async () => {
    try {
      const path = `${previewApiBase ?? `/api/projects/${projectId}`}/reviewed-scopes`;
      const response = isSignedIn
        ? await authenticatedFetch(getToken, path)
        : await fetch(path);
      if (!response.ok) throw new Error("Could not load estimates.");
      const data = (await response.json()) as {
        reviewed_scopes?: ReviewedScopeSummary[];
      };
      setScopes(data.reviewed_scopes ?? []);
      setStatus("ready");
    } catch {
      // Keep showing what's already there if a later refresh fails.
      setStatus((current) => (current === "ready" ? current : "error"));
    }
  }, [getToken, isSignedIn, previewApiBase, projectId]);

  const hasInitial = initialScopes != null;

  useEffect(() => {
    if (!initialScopes) return;
    setScopes(initialScopes);
    setStatus("ready");
  }, [initialScopes]);

  useEffect(() => {
    if (!isLoaded || (hasInitial && refreshKey === 0)) return;
    void load();
  }, [hasInitial, isLoaded, load, refreshKey]);

  useEffect(() => {
    if (status === "ready") onCountChange(countEstimates(loadedScopes));
  }, [loadedScopes, onCountChange, status]);

  if (status === "loading") {
    return (
      <p className="flex items-center gap-2 text-sm text-neutral-900">
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
        Loading estimates
      </p>
    );
  }

  // Dates wait for the visitor's own time zone.
  if (!hydrated) return null;

  if (status === "error") {
    return (
      <p className="text-sm text-neutral-900" role="alert">
        We couldn&apos;t load your estimates. Refresh the page to try again.
      </p>
    );
  }

  if (scopes.length === 0) {
    return (
      <p className="text-sm text-neutral-900">
        No estimates yet. When a contractor sends you one, it will show up
        here.
      </p>
    );
  }

  const estimateCount = countEstimates(scopes);

  return (
    <section className="space-y-3">
      <h2 className="sr-only">Estimates</h2>
      {estimateCount > 1 ? (
        <p className="text-sm text-neutral-900 -mt-4">
          {estimateCount} estimates, lowest price first
        </p>
      ) : null}
      <SectionSurface
        className={cn(
          "-mx-[var(--page-padding-x)] border-x-0 border-[var(--blueprint-line)] bg-transparent p-0",
          // With no line of text above, sit right under the tabs.
          estimateCount <= 1 && "-mt-8 border-t-0"
        )}
      >
        <ul className="divide-y divide-[var(--blueprint-line)]">
          {scopes.map((scope) => (
            <li key={scope.invitation.id}>
              <EstimateRow
                scope={scope}
                href={
                  reviewBasePath ??
                  `/projects/${projectId}/reviews/${scope.invitation.id}`
                }
              />
            </li>
          ))}
        </ul>
      </SectionSurface>
      {estimateCount > 0 ? (
        <p className="text-xs text-neutral-900">{PROPOSAL_DISCLAIMER}</p>
      ) : null}
    </section>
  );
}
