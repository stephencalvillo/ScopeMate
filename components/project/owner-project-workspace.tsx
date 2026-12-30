"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@clerk/nextjs";
import { OwnerProjectDetails } from "@/components/project/owner-project-details";
import { OwnerProjectTabs } from "@/components/project/owner-project-tabs";
import {
  countEstimates,
  OwnerEstimatesSection,
} from "@/components/project/owner-estimates-section";
import { OwnerScopeList } from "@/components/project/owner-scope-list";
import { SentScopesSection } from "@/components/project/sent-scopes-section";
import { MockupsSection } from "@/components/mockups/mockups-section";
import { PhotoUploadSection } from "@/components/photos/photo-upload-section";
import { UpdateProjectScopeDialog } from "@/components/scope/update-project-scope-dialog";
import { buildAcceptedScopePricing } from "@/lib/project/accepted-scope";
import { fetchProjectWithScopeClient } from "@/lib/project/load-project-client";
import { updateProjectSummaryClient } from "@/lib/project/update-project-client";
import {
  groupScopeItemsByCategory,
  withoutAnswerDerivedScopeItems,
} from "@/lib/scope/group-by-category";
import {
  createScopeItemsClient,
  restoreScopeItem,
  scanSummaryEditClient,
} from "@/lib/scope/scope-item-client";
import type { OwnerActivityData } from "@/lib/project/owner-activity-types";
import { pricesLastAgreedAt } from "@/lib/estimates/estimate-change";
import type { ProjectAcceptedProposalSummary } from "@/lib/estimates/proposal-decision-types";
import type { ProjectPreviewContext } from "@/lib/admin/preview-context";
import type { AiScopeItem, FollowUpQuestion, ProjectWithScope } from "@/types";

export function OwnerProjectWorkspace({
  project,
  activityRefreshKey = 0,
  previewContext,
  persistScopeItems = true,
  followUpQuestions,
  acceptedProposal,
  activity,
}: {
  project: ProjectWithScope;
  activityRefreshKey?: number;
  previewContext?: ProjectPreviewContext;
  persistScopeItems?: boolean;
  followUpQuestions?: FollowUpQuestion[];
  acceptedProposal?: ProjectAcceptedProposalSummary | null;
  /** Activity and Estimates data loaded with the page. */
  activity?: OwnerActivityData | null;
  onGeneratingChange?: (generating: boolean) => void;
}) {
  const { getToken, isSignedIn } = useAuth();
  const [summary, setSummary] = useState(project.ai_summary);
  const [items, setItems] = useState(project.scope_items);
  const [updateDialogOpen, setUpdateDialogOpen] = useState(false);
  const [estimateCount, setEstimateCount] = useState(() =>
    countEstimates(activity?.reviewedScopes ?? []),
  );
  const [needsReplyCount, setNeedsReplyCount] = useState(0);

  useEffect(() => {
    setSummary(project.ai_summary);
    setItems(project.scope_items);
  }, [project.ai_summary, project.scope_items]);

  // Once an estimate is accepted this page shows it in full: its prices, the
  // contractor's notes and any suggestions still waiting for an answer.
  const [openSuggestions, setOpenSuggestions] = useState(
    acceptedProposal?.openSuggestions ?? [],
  );
  const [suggestionRefreshKey, setSuggestionRefreshKey] = useState(0);

  useEffect(() => {
    setOpenSuggestions(acceptedProposal?.openSuggestions ?? []);
  }, [acceptedProposal]);

  const handleSuggestionUpdated = useCallback(async () => {
    setSuggestionRefreshKey((current) => current + 1);
    try {
      const latest = await fetchProjectWithScopeClient(project.id, getToken, {
        maxAttempts: 2,
      });
      setItems(latest.scope_items);
      setOpenSuggestions(latest.accepted_proposal?.openSuggestions ?? []);
    } catch {
      // The answer was saved; a page reload shows it.
    }
  }, [getToken, project.id]);

  const visibleItems = withoutAnswerDerivedScopeItems(items);
  const groupedItems = groupScopeItemsByCategory(visibleItems);
  const contractorNotes = acceptedProposal?.contractorNotes;

  const handleSaveSummary = useCallback(
    async (nextSummary: string) => {
      if (!persistScopeItems) {
        setSummary(nextSummary);
        return;
      }

      await updateProjectSummaryClient(
        project.id,
        nextSummary,
        isSignedIn ? getToken : undefined,
      );
      setSummary(nextSummary);
    },
    [getToken, isSignedIn, persistScopeItems, project.id],
  );

  const handleScanSummary = useCallback(
    (previousSummary: string, updatedSummary: string) =>
      scanSummaryEditClient(
        project.id,
        { previousSummary, updatedSummary },
        isSignedIn ? getToken : undefined,
      ),
    [getToken, isSignedIn, project.id],
  );

  const handleAddScannedItems = useCallback(
    async (newItems: AiScopeItem[]) => {
      const created = await createScopeItemsClient(
        project.id,
        newItems,
        isSignedIn ? getToken : undefined,
      );
      setItems((current) => [...current, ...created]);
    },
    [getToken, isSignedIn, project.id],
  );

  const reviewBasePath = previewContext
    ? "/adminpanel/preview/homeowner-project-review"
    : undefined;

  const details = (
    // From lg the two columns start right under the tabs, split by a line. The
    // left one pads its right side by the page padding, so the scope list's
    // full-width dividers end exactly on that line.
    <div className="flex flex-col gap-10 lg:-mt-8 lg:grid lg:grid-cols-[minmax(0,1fr)_20rem] lg:grid-rows-[auto_1fr] lg:gap-x-0">
      <section className="space-y-3 lg:pr-[var(--page-padding-x)] lg:pt-8">
        <h2 className="font-display text-lg text-neutral-900">
          Project summary
        </h2>
        {summary ? (
          <p className="text-sm leading-6 text-neutral-900">{summary}</p>
        ) : (
          <p className="text-sm text-neutral-900">No project summary yet.</p>
        )}
        {summary ? (
          <button
            type="button"
            className="text-sm text-neutral-900 transition-colors hover:text-neutral-900"
            onClick={() => setUpdateDialogOpen(true)}
          >
            Edit summary
          </button>
        ) : null}
      </section>

      {/* The line runs on past the content; AppShell clips it at the footer. */}
      <aside className="lg:relative lg:row-span-2 lg:pl-[var(--page-padding-x)] lg:pt-8 lg:before:absolute lg:before:-bottom-[100vh] lg:before:left-0 lg:before:top-0 lg:before:w-px lg:before:bg-[var(--blueprint-line)]">
        <div className="space-y-8 lg:sticky lg:top-[calc(5.5rem+var(--project-bar-height,0px))] lg:transition-[top] lg:duration-300">
          <OwnerProjectDetails
            projectId={project.id}
            projectType={project.project_type}
            previewApiBase={previewContext?.apiBasePath}
            followUpQuestions={followUpQuestions}
          />
          <PhotoUploadSection
            projectId={project.id}
            layout="sidebar"
            previewApiBase={previewContext?.apiBasePath}
          />
          <MockupsSection
            projectId={project.id}
            layout="sidebar"
            preview={Boolean(previewContext)}
          />
        </div>
      </aside>

      <div className="space-y-10 lg:pr-[var(--page-padding-x)]">
        {contractorNotes ? (
          <section className="space-y-3">
            <h2 className="font-display text-lg text-neutral-900">
              Notes from {acceptedProposal?.contractorName}
            </h2>
            <p className="whitespace-pre-wrap text-sm leading-6 text-neutral-900">
              {contractorNotes}
            </p>
          </section>
        ) : null}
        <OwnerScopeList
          projectId={project.id}
          groups={groupedItems}
          persist={persistScopeItems}
          accepted={
            acceptedProposal
              ? {
                  pricing: buildAcceptedScopePricing({
                    items: visibleItems,
                    lineItems: acceptedProposal.estimate.line_items ?? [],
                    acceptedAt: acceptedProposal.estimate.accepted_at,
                    pricedAt: pricesLastAgreedAt(acceptedProposal.changes),
                    openSuggestionIds: openSuggestions.map((entry) => entry.id),
                  }),
                  openSuggestions,
                  onSuggestionUpdated: () => void handleSuggestionUpdated(),
                }
              : undefined
          }
          onCreated={(created) => setItems((current) => [...current, created])}
          onUpdated={(updated) =>
            setItems((current) =>
              current.map((entry) =>
                entry.id === updated.id ? updated : entry,
              ),
            )
          }
          onRemoved={(itemId) =>
            setItems((current) =>
              current.filter((entry) => entry.id !== itemId),
            )
          }
          onRestore={(item) =>
            setItems((current) => restoreScopeItem(current, item))
          }
        />
      </div>
    </div>
  );

  return (
    <>
      {summary ? (
        <UpdateProjectScopeDialog
          summary={summary}
          open={updateDialogOpen}
          onOpenChange={setUpdateDialogOpen}
          onUpdate={handleSaveSummary}
          scanForNewItems={persistScopeItems ? handleScanSummary : undefined}
          onAddItems={persistScopeItems ? handleAddScannedItems : undefined}
        />
      ) : null}

      <OwnerProjectTabs
        estimateCount={estimateCount}
        needsReplyCount={needsReplyCount}
        panels={{
          details,
          estimates: (
            <OwnerEstimatesSection
              projectId={project.id}
              refreshKey={activityRefreshKey + suggestionRefreshKey}
              previewApiBase={previewContext?.apiBasePath}
              reviewBasePath={reviewBasePath}
              onCountChange={setEstimateCount}
              initialScopes={activity?.reviewedScopes}
            />
          ),
          activity: (
            <SentScopesSection
              acceptedInvitationId={acceptedProposal?.invitationId}
              acceptedAt={acceptedProposal?.estimate.accepted_at}
              estimateChanges={acceptedProposal?.changes}
              projectId={project.id}
              refreshKey={activityRefreshKey + suggestionRefreshKey}
              previewApiBase={previewContext?.apiBasePath}
              reviewBasePath={reviewBasePath}
              onPendingCountChange={setNeedsReplyCount}
              initialActivity={activity}
              onSuggestionUpdated={() => void handleSuggestionUpdated()}
            />
          ),
        }}
      />
    </>
  );
}
