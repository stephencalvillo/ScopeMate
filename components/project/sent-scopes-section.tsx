"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import {
  CircleAlert,
  CheckCircle2,
  ChevronDown,
  CircleDollarSign,
  Eye,
  FileText,
  Loader2,
} from "lucide-react";
import { SuggestionCard } from "@/components/suggestions/suggestion-card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { SectionSurface } from "@/components/layout/page-section";
import { cn } from "@/lib/utils";
import { authenticatedFetch } from "@/lib/auth/authenticated-fetch-client";
import { buildSentScopeRows, type SentScopeRow } from "@/lib/project/sent-scope-rows";
import { useHydrated } from "@/lib/navigation/use-hydrated";
import type { OwnerActivityData } from "@/lib/project/owner-activity-types";
import { useProjectShareDialog } from "@/components/project/project-share-ui";
import type {
  ContractorInvitationWithReview,
  ScopeSuggestionWithMeta,
} from "@/types";

/**
 * Quiet row action. Same hit area as a default button (`h-11 px-5`) on a faint
 * grey fill, with no stroke or shadow.
 */
const sentScopeActionClassName =
  "inline-flex h-11 shrink-0 max-sm:ml-9 max-sm:self-start cursor-pointer items-center justify-center whitespace-nowrap rounded-none border-0 bg-neutral-100 px-5 py-2 text-sm font-medium text-neutral-900 shadow-none transition-colors duration-150 hover:bg-neutral-200 hover:text-neutral-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] active:bg-neutral-200 active:shadow-none";

type SentScopesData = Pick<OwnerActivityData, "invitations" | "suggestions">;

/** Rows shown before "Show more". */
const COLLAPSED_ROW_COUNT = 3;

function RowIcon({ kind }: { kind: SentScopeRow["kind"] }) {
  return (
    <span className="flex h-6 w-6 shrink-0 items-center justify-center bg-neutral-100">
      {kind === "question" ? (
        <CircleAlert className="h-4 w-4 text-red-500" aria-hidden />
      ) : kind === "accepted" ? (
        <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden />
      ) : kind === "submitted" ? (
        <CircleDollarSign
          className="h-4 w-4 text-[var(--blueprint-blue)]"
          aria-hidden
        />
      ) : kind === "opened" ? (
        <Eye className="h-4 w-4 text-neutral-900" aria-hidden />
      ) : (
        <FileText className="h-4 w-4 text-neutral-900" aria-hidden />
      )}
    </span>
  );
}

export function SentScopesSection({
  projectId,
  refreshKey = 0,
  previewApiBase,
  reviewBasePath,
  acceptedInvitationId,
  acceptedAt,
  onPendingCountChange,
  onSuggestionUpdated,
  initialActivity,
}: {
  projectId: string;
  refreshKey?: number;
  previewApiBase?: string;
  reviewBasePath?: string;
  acceptedInvitationId?: string | null;
  acceptedAt?: string | null;
  onPendingCountChange?: (count: number) => void;
  onSuggestionUpdated?: () => void;
  /** Loaded with the page; without it this fetches its own. */
  initialActivity?: SentScopesData | null;
}) {
  const router = useRouter();
  const { getToken, isLoaded, isSignedIn } = useAuth();
  const { openShareDialog } = useProjectShareDialog();
  const hydrated = useHydrated();
  const [data, setData] = useState<SentScopesData | null>(
    initialActivity ?? null
  );
  // Dates wait for the visitor's own time zone.
  const rows = useMemo(
    () =>
      data && hydrated
        ? buildSentScopeRows(
            data.invitations,
            data.suggestions,
            new Date(),
            acceptedInvitationId && acceptedAt
              ? { invitationId: acceptedInvitationId, acceptedAt }
              : null
          )
        : [],
    [acceptedAt, acceptedInvitationId, data, hydrated]
  );
  const [activeRow, setActiveRow] = useState<SentScopeRow | null>(null);
  const [showAll, setShowAll] = useState(false);
  const visibleRows = showAll ? rows : rows.slice(0, COLLAPSED_ROW_COUNT);
  const hiddenCount = rows.length - COLLAPSED_ROW_COUNT;

  const loadRows = useCallback(async () => {
    const apiBase = previewApiBase ?? `/api/projects/${projectId}`;
    const fetchProjectApi = (path: string) =>
      isSignedIn ? authenticatedFetch(getToken, path) : fetch(path);

    try {
      const [invitationsResponse, suggestionsResponse] = await Promise.all([
        fetchProjectApi(`${apiBase}/invitations`),
        fetchProjectApi(`${apiBase}/suggestions`),
      ]);
      const [invitationsData, suggestionsData] = await Promise.all([
        invitationsResponse.json(),
        suggestionsResponse.json(),
      ]);

      const invitations = (
        invitationsResponse.ok ? (invitationsData.invitations ?? []) : []
      ) as ContractorInvitationWithReview[];
      const suggestions = (
        suggestionsResponse.ok ? (suggestionsData.suggestions ?? []) : []
      ) as ScopeSuggestionWithMeta[];

      setData({ invitations, suggestions });
    } catch {
      // Keep showing what's already there if a later refresh fails.
      setData((current) => current ?? { invitations: [], suggestions: [] });
    }
  }, [getToken, isSignedIn, previewApiBase, projectId]);

  const hasInitial = initialActivity != null;

  useEffect(() => {
    if (initialActivity) setData(initialActivity);
  }, [initialActivity]);

  useEffect(() => {
    if (!isLoaded || (hasInitial && refreshKey === 0)) return;
    void loadRows();
  }, [hasInitial, isLoaded, loadRows, refreshKey]);

  useEffect(() => {
    if (!data || !hydrated) return;
    onPendingCountChange?.(
      rows.reduce((sum, row) => sum + row.pendingSuggestions.length, 0)
    );
  }, [data, hydrated, onPendingCountChange, rows]);

  function reviewHref(row: SentScopeRow) {
    if (reviewBasePath) return reviewBasePath;
    return `/projects/${projectId}/reviews/${row.invitationId}`;
  }

  function openReview(row: SentScopeRow) {
    if (row.pendingSuggestions.length > 0) {
      setActiveRow(row);
      return;
    }

    router.push(reviewHref(row));
  }

  return (
    <section className="space-y-3">
      <h2 className="sr-only">Activity</h2>

      {data && !hydrated ? null : !data ? (
        <p className="flex items-center gap-2 text-sm text-neutral-900">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
          Loading activity
        </p>
      ) : rows.length === 0 ? (
        <p className="text-sm text-neutral-900">
          No one has opened a scope yet. A row shows up here after someone
          opens the link.
        </p>
      ) : (
        // Phones: edge-to-edge divider lines instead of a box, like the scope
        // list. The line under the tabs doubles as the top one.
        <SectionSurface className="border-black p-0 max-md:-mx-[var(--page-padding-x)] max-md:-mt-8 max-md:border-x-0 max-md:border-t-0 max-md:bg-transparent">
          <ul>
            {visibleRows.map((row, index) => {
              const isReview = row.action === "review";

              return (
                <li
                  key={row.id}
                  className={
                    index < visibleRows.length - 1 || hiddenCount > 0
                      ? "border-b border-black md:border-[var(--border)]"
                      : undefined
                  }
                >
                  <div
                    className={cn(
                      "flex w-full flex-col gap-3 px-[var(--page-padding-x)] py-4 text-left sm:flex-row sm:items-center md:px-4",
                      isReview &&
                        "cursor-pointer transition-colors hover:bg-neutral-50/80"
                    )}
                    role={isReview ? "button" : undefined}
                    tabIndex={isReview ? 0 : undefined}
                    onClick={isReview ? () => openReview(row) : undefined}
                    onKeyDown={
                      isReview
                        ? (event) => {
                            if (event.key === "Enter" || event.key === " ") {
                              event.preventDefault();
                              openReview(row);
                            }
                          }
                        : undefined
                    }
                  >
                    <div className="flex min-w-0 flex-1 items-start gap-3">
                      <RowIcon kind={row.kind} />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-neutral-900">
                          {row.title}
                        </p>
                        <p className="text-sm text-neutral-900">{row.meta}</p>
                      </div>
                    </div>
                    {row.action === "share" ? (
                      <button
                        type="button"
                        className={sentScopeActionClassName}
                        onClick={(event) => {
                          event.stopPropagation();
                          void openShareDialog();
                        }}
                      >
                        Share again
                      </button>
                    ) : (
                      <button
                        type="button"
                        className={sentScopeActionClassName}
                        onClick={(event) => {
                          event.stopPropagation();
                          openReview(row);
                        }}
                      >
                        {/* Nothing left to decide once an estimate is accepted,
                            except questions still waiting for a reply. */}
                        {acceptedInvitationId && row.kind !== "question"
                          ? "View"
                          : "Review"}
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
          {hiddenCount > 0 ? (
            <button
              type="button"
              className="flex w-full items-center justify-center gap-1.5 px-4 py-3 text-sm font-bold text-neutral-900 transition-colors hover:bg-neutral-50/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--ring)]"
              aria-expanded={showAll}
              onClick={() => setShowAll((current) => !current)}
            >
              {showAll ? "Show less" : `Show ${hiddenCount} more`}
              <ChevronDown
                className={`h-4 w-4 transition-transform ${showAll ? "rotate-180" : ""}`}
                aria-hidden
              />
            </button>
          ) : null}
        </SectionSurface>
      )}

      <Dialog
        open={activeRow !== null}
        onOpenChange={(open) => {
          if (!open) setActiveRow(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {activeRow?.title ?? "Contractor feedback"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {activeRow?.pendingSuggestions.map((suggestion) => (
              <SuggestionCard
                key={suggestion.id}
                projectId={projectId}
                suggestion={suggestion}
                variant="needs-attention"
                reviewUrl={reviewHref(activeRow)}
                onUpdated={() => {
                  void loadRows();
                  setActiveRow(null);
                  router.refresh();
                  onSuggestionUpdated?.();
                }}
              />
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}
