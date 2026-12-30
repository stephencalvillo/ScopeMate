"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import {
  CircleAlert,
  CheckCircle2,
  CircleDollarSign,
  Eye,
  FileText,
  Loader2,
  XCircle,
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
import type { EstimateChange } from "@/lib/estimates/estimate-change";
import type { OwnerActivityData } from "@/lib/project/owner-activity-types";
import { useProjectShareDialog } from "@/components/project/project-share-ui";
import type {
  ContractorInvitationWithReview,
  ScopeSuggestionWithMeta,
} from "@/types";

/**
 * Quiet row label, sized like a default button on a faint grey fill. With a
 * mouse it stays hidden until its row is hovered or focused; touch screens
 * can't hover, so there it always shows.
 */
const sentScopeActionClassName =
  "inline-flex h-11 shrink-0 items-center justify-center whitespace-nowrap bg-neutral-100 px-5 py-2 text-sm font-medium text-neutral-900 transition duration-150 group-hover:bg-neutral-200 max-sm:ml-9 max-sm:self-start sm:[@media(hover:hover)]:opacity-0 sm:[@media(hover:hover)]:group-hover:opacity-100 sm:[@media(hover:hover)]:group-focus-visible:opacity-100";

type SentScopesData = Pick<OwnerActivityData, "invitations" | "suggestions">;

function RowIcon({ kind }: { kind: SentScopeRow["kind"] }) {
  return (
    <span className="flex h-6 w-6 shrink-0 items-center justify-center bg-neutral-100">
      {kind === "question" ? (
        <CircleAlert className="h-4 w-4 text-red-500" aria-hidden />
      ) : kind === "accepted" || kind === "change_approved" ? (
        <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden />
      ) : kind === "change_declined" ? (
        <XCircle className="h-4 w-4 text-neutral-900" aria-hidden />
      ) : kind === "submitted" || kind === "change_proposed" ? (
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
  estimateChanges,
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
  estimateChanges?: EstimateChange[];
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
              : null,
            estimateChanges
          )
        : [],
    [acceptedAt, acceptedInvitationId, data, estimateChanges, hydrated]
  );
  const [activeRow, setActiveRow] = useState<SentScopeRow | null>(null);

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
          No activity yet. Links you send and replies from contractors will
          show up here.
        </p>
      ) : (
        // Edge-to-edge divider lines instead of a box, like the scope list.
        // The line under the tabs doubles as the top one.
        <SectionSurface className="-mx-[var(--page-padding-x)] -mt-8 border-x-0 border-t-0 border-[var(--blueprint-line)] bg-transparent p-0">
          <ul className="divide-y divide-[var(--blueprint-line)]">
            {rows.map((row) => {
              const openRow = () => {
                if (row.action === "share") void openShareDialog();
                else if (row.action === "change") {
                  window.scrollTo({ top: 0, behavior: "smooth" });
                } else openReview(row);
              };

              return (
                <li key={row.id}>
                  {/* The whole row is the button; the label on the right only
                      shows what a click does. */}
                  <div
                    className="group flex w-full cursor-pointer flex-col gap-3 px-[var(--page-padding-x)] py-4 text-left transition-colors hover:bg-neutral-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--ring)] sm:flex-row sm:items-center"
                    role="button"
                    tabIndex={0}
                    onClick={openRow}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        openRow();
                      }
                    }}
                  >
                    <div className="flex min-w-0 flex-1 items-start gap-3">
                      <RowIcon kind={row.kind} />
                      <div className="min-w-0 flex-1">
                        <p className="break-words text-sm font-semibold text-neutral-900">
                          {row.title}
                        </p>
                        <p className="text-sm text-neutral-900">{row.meta}</p>
                      </div>
                    </div>
                    <span className={sentScopeActionClassName}>
                      {/* Nothing left to decide once an estimate is accepted,
                          except questions still waiting for a reply. */}
                      {row.action === "share"
                        ? "Share again"
                        : acceptedInvitationId &&
                            row.action !== "change" &&
                            row.kind !== "question"
                          ? "View"
                          : "Review"}
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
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
