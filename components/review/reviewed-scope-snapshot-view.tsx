"use client";

import { useMemo, useState, type ReactNode } from "react";
import { useAuth } from "@clerk/nextjs";
import { Check, Loader2, MessageSquare, X } from "lucide-react";
import { IconActionButton } from "@/components/review/icon-action-button";
import { EstimateRangeHeader } from "@/components/estimate/estimate-range-inputs";
import { SubmittedScopeEstimateRange } from "@/components/estimate/submitted-scope-estimate-range";
import { ScopeItemWithEstimateRange } from "@/components/scope/scope-item-with-estimate-range";
import { ScopeCategoryGroup } from "@/components/scope/scope-category-group";
import { ScopeSummary } from "@/components/scope/scope-summary";
import { ProjectDetailFactList } from "@/components/project/project-detail-fact-list";
import { PageSection, SectionSurface } from "@/components/layout/page-section";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  groupScopeItemsByCategory,
  compareScopeCategories,
} from "@/lib/scope/group-by-category";
import {
  listProjectDetailFacts,
  projectDetailScopeItemIds,
} from "@/lib/project/project-detail-facts";
import type { ProjectDetailFact } from "@/lib/project/project-detail-facts";
import {
  countVisibleContractorChanges,
  formatContractorViewChangeStatus,
  isContractorCommentOnItem,
} from "@/lib/contractor/review-change-status";
import { sendSuggestionAction } from "@/lib/suggestions/suggestion-actions-client";
import { cn } from "@/lib/utils";
import { snapshotItemToScopeItem } from "@/lib/contractor/review-scope-snapshot";
import { buildSubmittedEstimateDisplay } from "@/lib/estimates/submitted-estimate-display";
import type { SubmittedEstimateDisplay } from "@/lib/estimates/submitted-estimate-display";
import type {
  ContractorEstimate,
  FollowUpQuestion,
  ReviewScopeSnapshot,
  ReviewScopeSnapshotSuggestion,
  ScopeItem,
  ScopeSuggestionWithMeta,
} from "@/types";

type ScopeView = "submitted" | "current";

function SuggestionTypeLabel({ label }: { label: string }) {
  return (
    <p className="flex items-center gap-1.5 text-xs text-neutral-900">
      <MessageSquare
        className="h-3.5 w-3.5 shrink-0 text-neutral-900"
        aria-hidden
      />
      <span>{label}</span>
    </p>
  );
}

function editSuggestionForItem(
  suggestions: ReviewScopeSnapshotSuggestion[],
  itemId: string
) {
  return suggestions.find((entry) => isContractorCommentOnItem(entry, itemId));
}

function addSuggestionsForCategory(
  suggestions: ReviewScopeSnapshotSuggestion[],
  category: string
) {
  return suggestions.filter(
    (entry) =>
      entry.suggestion_type === "add" && (entry.category ?? "other") === category
  );
}

function ScopeViewSegmentedControl({
  value,
  onChange,
  contractorName,
}: {
  value: ScopeView;
  onChange: (value: ScopeView) => void;
  contractorName: string;
}) {
  const fromContractorLabel = `From ${contractorName.trim().split(/\s+/)[0] || contractorName}`;

  return (
    <div className="w-fit max-w-full shrink-0 overflow-x-auto overscroll-x-contain">
      <div
        className="inline-flex w-max rounded-none border border-[var(--border)] bg-white p-0.5"
        role="tablist"
        aria-label="Scope view"
      >
        {(
          [
            { id: "submitted" as const, label: fromContractorLabel },
            { id: "current" as const, label: "Original" },
          ] as const
        ).map((option) => (
          <Button
            key={option.id}
            type="button"
            role="tab"
            aria-selected={value === option.id}
            size="sm"
            variant="ghost"
            className={cn(
              "h-9 shrink-0 whitespace-nowrap px-3 text-base",
              value === option.id &&
                "bg-neutral-900 text-white hover:bg-neutral-900 hover:text-white active:bg-neutral-900"
            )}
            onClick={() => onChange(option.id)}
          >
            {option.label}
          </Button>
        ))}
      </div>
    </div>
  );
}

function InlineSuggestionActions({
  projectId,
  suggestion,
  variant,
  onRespond,
  onUpdated,
  onError,
}: {
  projectId: string;
  suggestion: ScopeSuggestionWithMeta;
  variant: "comment" | "add";
  onRespond: () => void;
  onUpdated: () => void;
  onError: (message: string | null) => void;
}) {
  const { getToken } = useAuth();
  const [loading, setLoading] = useState<"accept" | "reject" | null>(null);

  async function decide(action: "accept" | "reject") {
    setLoading(action);
    onError(null);
    try {
      await sendSuggestionAction({
        projectId,
        suggestionId: suggestion.id,
        action,
        getToken,
      });
      onUpdated();
    } catch (caught) {
      onError(
        caught instanceof Error ? caught.message : "Something went wrong."
      );
    } finally {
      setLoading(null);
    }
  }

  if (suggestion.status === "accepted") {
    return (
      <p className="shrink-0 text-xs font-medium text-neutral-900">Accepted</p>
    );
  }

  if (suggestion.status === "rejected") {
    return (
      <p className="shrink-0 text-xs font-medium text-neutral-900">Declined</p>
    );
  }

  if (suggestion.status === "follow_up_requested") {
    return (
      <p className="max-w-[9rem] shrink-0 text-right text-xs text-neutral-900">
        Waiting for contractor
      </p>
    );
  }

  if (suggestion.status !== "pending") {
    return null;
  }

  return (
    <div className="flex shrink-0 items-center gap-0.5">
      <IconActionButton
        label="Respond"
        onClick={onRespond}
        disabled={loading !== null}
      >
        <MessageSquare className="h-4 w-4" aria-hidden />
      </IconActionButton>
      {variant === "add" ? (
        <>
          <IconActionButton
            label="Accept"
            onClick={() => void decide("accept")}
            disabled={loading !== null}
            loading={loading === "accept"}
          >
            <Check className="h-4 w-4" aria-hidden />
          </IconActionButton>
          <IconActionButton
            label="Decline"
            onClick={() => void decide("reject")}
            disabled={loading !== null}
            loading={loading === "reject"}
          >
            <X className="h-4 w-4" aria-hidden />
          </IconActionButton>
        </>
      ) : (
        <IconActionButton
          label="Dismiss"
          onClick={() => void decide("reject")}
          disabled={loading !== null}
          loading={loading === "reject"}
        >
          <X className="h-4 w-4" aria-hidden />
        </IconActionButton>
      )}
    </div>
  );
}

function InlineRespondForm({
  projectId,
  suggestionId,
  onCancel,
  onUpdated,
}: {
  projectId: string;
  suggestionId: string;
  onCancel: () => void;
  onUpdated: () => void;
}) {
  const { getToken } = useAuth();
  const [loading, setLoading] = useState(false);
  const [respondMessage, setRespondMessage] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function submitRespond(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await sendSuggestionAction({
        projectId,
        suggestionId,
        action: "follow-up",
        message: respondMessage,
        getToken,
      });
      onUpdated();
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Could not send response."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submitRespond} className="space-y-2">
      <Textarea
        value={respondMessage}
        onChange={(event) => setRespondMessage(event.target.value)}
        placeholder="Ask a follow-up question"
        rows={2}
      />
      <div className="flex flex-wrap gap-1">
        <Button type="submit" size="sm" disabled={loading || !respondMessage.trim()}>
          Send
        </Button>
        <Button type="button" size="sm" variant="ghost" disabled={loading} onClick={onCancel}>
          Cancel
        </Button>
      </div>
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
    </form>
  );
}

/** A contractor suggestion or comment, with reply, accept and decline. */
export function InlineSnapshotSuggestion({
  projectId,
  snapshotSuggestion,
  liveSuggestion,
  onUpdated,
}: {
  projectId: string;
  snapshotSuggestion: ReviewScopeSnapshotSuggestion;
  liveSuggestion?: ScopeSuggestionWithMeta;
  onUpdated: () => void;
}) {
  const [showRespond, setShowRespond] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const isAdd = snapshotSuggestion.suggestion_type === "add";
  const variant = isAdd ? "add" : "comment";
  const showActions = Boolean(liveSuggestion);

  return (
    // Suggested items sit under their own heading, in line with the homeowner's
    // items. Comments stay indented under the item they are about.
    <div className={cn("space-y-2", !isAdd && "ml-6")}>
      <div className="overflow-visible rounded-none border border-dashed border-neutral-300 bg-neutral-50 px-3 py-2">
        <div
          className={cn(
            "flex justify-between gap-3 overflow-visible",
            isAdd ? "items-center" : "items-start"
          )}
        >
          <div className="min-w-0 flex-1 space-y-1 text-left">
            {isAdd ? null : <SuggestionTypeLabel label="Contractor comment" />}
            {isAdd ? (
              <>
                {snapshotSuggestion.suggested_text ? (
                  <p className="text-sm font-medium leading-5 text-neutral-900">
                    {snapshotSuggestion.suggested_text}
                  </p>
                ) : null}
                {snapshotSuggestion.contractor_note ? (
                  <p className="text-sm leading-5 text-neutral-900">
                    {snapshotSuggestion.contractor_note}
                  </p>
                ) : null}
              </>
            ) : (
              <>
                {snapshotSuggestion.contractor_note ? (
                  <p className="text-sm text-neutral-900">
                    {snapshotSuggestion.contractor_note}
                  </p>
                ) : null}
                {snapshotSuggestion.suggested_text ? (
                  <p className="text-sm text-neutral-900">
                    {snapshotSuggestion.suggested_text}
                  </p>
                ) : null}
              </>
            )}

            {liveSuggestion?.follow_ups && liveSuggestion.follow_ups.length > 0 ? (
              <div className="space-y-1 pt-1">
                {liveSuggestion.follow_ups.map((entry) => (
                  <div key={entry.id} className="text-sm">
                    <p className="font-medium text-neutral-900">
                      {entry.author_role === "homeowner"
                        ? "You asked"
                        : "Contractor replied"}
                    </p>
                    <p className="text-neutral-900">{entry.message}</p>
                  </div>
                ))}
              </div>
            ) : null}
          </div>

          {showActions && !showRespond ? (
            <div className="flex shrink-0 flex-col items-end gap-1 overflow-visible">
              <InlineSuggestionActions
                projectId={projectId}
                suggestion={liveSuggestion!}
                variant={variant}
                onRespond={() => {
                  setActionError(null);
                  setShowRespond(true);
                }}
                onUpdated={onUpdated}
                onError={setActionError}
              />
            </div>
          ) : null}
        </div>
        {actionError ? (
          <p className="pt-2 text-sm text-red-600" role="alert">
            {actionError}
          </p>
        ) : null}
      </div>

      {showActions && showRespond ? (
        <InlineRespondForm
          projectId={projectId}
          suggestionId={liveSuggestion!.id}
          onCancel={() => setShowRespond(false)}
          onUpdated={onUpdated}
        />
      ) : null}
    </div>
  );
}

function ProjectDetailsSection({ facts }: { facts: ProjectDetailFact[] }) {
  if (facts.length === 0) return null;

  return (
    <PageSection title="Details">
      <SectionSurface>
        <ProjectDetailFactList facts={facts} />
      </SectionSurface>
    </PageSection>
  );
}

function CurrentScopeList({
  items,
  estimateDisplay,
  detailItemIds,
}: {
  items: ScopeItem[];
  estimateDisplay?: SubmittedEstimateDisplay | null;
  detailItemIds: Set<string>;
}) {
  const groups = useMemo(
    () =>
      groupScopeItemsByCategory(
        items.filter((item) => !detailItemIds.has(item.id))
      ),
    [detailItemIds, items]
  );
  const usesItemPricing = estimateDisplay?.pricingMode === "item";
  const usesSectionPricing = estimateDisplay?.pricingMode === "section";

  if (groups.length === 0) {
    return (
      <p className="text-sm text-neutral-900">
        This project does not have any scope items yet.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      {estimateDisplay && usesItemPricing ? (
        <EstimateRangeHeader />
      ) : null}
      {groups.map((group) => {
        const sectionRange = estimateDisplay?.sectionRanges.get(group.category);

        return (
          <ScopeCategoryGroup
            key={group.category}
            category={group.category}
            itemCount={group.items.length}
            chevronAfterAside={usesSectionPricing && Boolean(sectionRange)}
            headerAside={
              usesSectionPricing && sectionRange ? (
                <SubmittedScopeEstimateRange
                  className="h-auto md:h-11"
                  laborCost={sectionRange.labor_cost}
                  materialCost={sectionRange.material_cost}
                />
              ) : null
            }
          >
            {group.items.map((item) => {
              const itemRange = estimateDisplay?.scopeItemRanges.get(item.id);

              return (
                <ScopeItemWithEstimateRange
                  key={item.id}
                  item={item}
                  range={usesItemPricing ? itemRange : null}
                />
              );
            })}
          </ScopeCategoryGroup>
        );
      })}
    </div>
  );
}

function SubmittedScopeList({
  snapshot,
  projectId,
  suggestionsById,
  onUpdated,
  estimateDisplay,
  detailItemIds,
}: {
  snapshot: ReviewScopeSnapshot;
  projectId: string;
  suggestionsById: Map<string, ScopeSuggestionWithMeta>;
  onUpdated: () => void;
  estimateDisplay?: SubmittedEstimateDisplay | null;
  detailItemIds: Set<string>;
}) {
  const items = useMemo(
    () =>
      snapshot.scope_items.map((item) =>
        snapshotItemToScopeItem(item, projectId, snapshot.captured_at)
      ),
    [projectId, snapshot]
  );

  const groups = useMemo(() => {
    const baseGroups = groupScopeItemsByCategory(items);
    const categoriesWithAdds = new Set(
      snapshot.suggestions
        .filter((entry) => entry.suggestion_type === "add")
        .map((entry) => entry.category ?? "other")
    );
    const existingCategories = new Set(baseGroups.map((group) => group.category));

    for (const category of categoriesWithAdds) {
      if (!existingCategories.has(category)) {
        baseGroups.push({ category, items: [] });
      }
    }

    return baseGroups.sort((a, b) =>
      compareScopeCategories(a.category, b.category)
    );
  }, [items, snapshot.suggestions]);

  const usesItemPricing = estimateDisplay?.pricingMode === "item";
  const usesSectionPricing = estimateDisplay?.pricingMode === "section";

  if (groups.length === 0) {
    return (
      <p className="text-sm text-neutral-900">
        This review did not include any scope items.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      {estimateDisplay && usesItemPricing ? (
        <EstimateRangeHeader />
      ) : null}
      {groups.map((group) => {
        const addSuggestions = addSuggestionsForCategory(
          snapshot.suggestions,
          group.category
        );
        const visibleItems = group.items.filter(
          (item) => !detailItemIds.has(item.id)
        );
        if (visibleItems.length === 0 && addSuggestions.length === 0) {
          return null;
        }

        const sectionRange = estimateDisplay?.sectionRanges.get(group.category);

        return (
          <ScopeCategoryGroup
            key={group.category}
            category={group.category}
            itemCount={visibleItems.length + addSuggestions.length}
            chevronAfterAside={usesSectionPricing && Boolean(sectionRange)}
            headerAside={
              usesSectionPricing && sectionRange ? (
                <SubmittedScopeEstimateRange
                  className="h-auto md:h-11"
                  laborCost={sectionRange.labor_cost}
                  materialCost={sectionRange.material_cost}
                />
              ) : null
            }
          >
            {visibleItems.map((item) => {
              const editSuggestion = editSuggestionForItem(
                snapshot.suggestions,
                item.id
              );
              const itemRange = estimateDisplay?.scopeItemRanges.get(item.id);

              return (
                <div key={item.id} className="space-y-2">
                  <ScopeItemWithEstimateRange
                    item={item}
                    showAttribution={false}
                    range={usesItemPricing ? itemRange : null}
                  />
                  {editSuggestion ? (
                    <InlineSnapshotSuggestion
                      projectId={projectId}
                      snapshotSuggestion={editSuggestion}
                      liveSuggestion={suggestionsById.get(editSuggestion.id)}
                      onUpdated={onUpdated}
                    />
                  ) : null}
                </div>
              );
            })}

            {addSuggestions.length > 0 ? (
              <div
                className={cn(
                  "space-y-2",
                  visibleItems.length > 0 &&
                    "mt-4 border-t border-[var(--border)] pt-4"
                )}
              >
                <h3 className="text-xs font-semibold text-neutral-900">
                  Contractor suggestions
                </h3>
                {addSuggestions.map((suggestion) => (
                  <InlineSnapshotSuggestion
                    key={suggestion.id}
                    projectId={projectId}
                    snapshotSuggestion={suggestion}
                    liveSuggestion={suggestionsById.get(suggestion.id)}
                    onUpdated={onUpdated}
                  />
                ))}
              </div>
            ) : null}
          </ScopeCategoryGroup>
        );
      })}
    </div>
  );
}

function ContractorNotes({ notes }: { notes?: string | null }) {
  const trimmed = notes?.trim();
  if (!trimmed) return null;

  return (
    <PageSection title="Notes from contractor">
      <SectionSurface>
        <p className="whitespace-pre-wrap text-sm text-neutral-900">{trimmed}</p>
      </SectionSurface>
    </PageSection>
  );
}

export function ReviewedScopeSnapshotView({
  projectId,
  snapshot,
  currentSummary,
  currentItems,
  contractorName,
  suggestions,
  estimate,
  onUpdated,
  embedded = false,
  contractorNotes,
  belowNotes,
  followUpQuestions = [],
  projectType,
}: {
  projectId: string;
  snapshot: ReviewScopeSnapshot | null;
  currentSummary: string | null;
  currentItems: ScopeItem[];
  contractorName: string;
  suggestions: ScopeSuggestionWithMeta[];
  estimate?: ContractorEstimate | null;
  onUpdated: () => void;
  embedded?: boolean;
  contractorNotes?: string | null;
  belowNotes?: ReactNode;
  followUpQuestions?: FollowUpQuestion[];
  projectType?: string;
}) {
  const [view, setView] = useState<ScopeView>("submitted");

  const suggestionsById = useMemo(
    () => new Map(suggestions.map((suggestion) => [suggestion.id, suggestion])),
    [suggestions]
  );

  const snapshotItems = useMemo(
    () =>
      snapshot
        ? snapshot.scope_items.map((item) =>
            snapshotItemToScopeItem(item, projectId, snapshot.captured_at)
          )
        : [],
    [projectId, snapshot]
  );

  const detailItemIds = useMemo(
    () =>
      projectDetailScopeItemIds(
        followUpQuestions,
        [...currentItems, ...snapshotItems],
        projectType
      ),
    [currentItems, followUpQuestions, projectType, snapshotItems]
  );

  const detailFacts = useMemo(
    () =>
      listProjectDetailFacts(followUpQuestions, projectType, [
        ...currentItems,
        ...snapshotItems,
      ]),
    [currentItems, followUpQuestions, projectType, snapshotItems]
  );

  const contractorChangeStatus = useMemo(() => {
    if (!snapshot) return null;

    const visibleScopeItemIds = snapshotItems
      .filter((item) => !detailItemIds.has(item.id))
      .map((item) => item.id);
    const { commentCount, suggestionCount } = countVisibleContractorChanges(
      snapshot.suggestions,
      visibleScopeItemIds
    );

    return formatContractorViewChangeStatus(commentCount, suggestionCount);
  }, [detailItemIds, snapshot, snapshotItems]);

  const submittedEstimateDisplay = useMemo(
    () =>
      estimate?.line_items
        ? buildSubmittedEstimateDisplay({
            scopeItems: snapshotItems,
            lineItems: estimate.line_items,
          })
        : null,
    [estimate?.line_items, snapshotItems]
  );

  const currentEstimateDisplay = useMemo(
    () =>
      estimate?.line_items
        ? buildSubmittedEstimateDisplay({
            scopeItems: currentItems,
            lineItems: estimate.line_items,
          })
        : null,
    [currentItems, estimate?.line_items]
  );

  return (
    <section className="space-y-6">
      {snapshot ? (
        <div className="flex flex-wrap items-center gap-4">
          <ScopeViewSegmentedControl
            value={view}
            onChange={setView}
            contractorName={contractorName}
          />
          {view === "submitted" && contractorChangeStatus ? (
            <p className="text-sm text-neutral-900">{contractorChangeStatus}</p>
          ) : null}
        </div>
      ) : null}

      {!snapshot ? (
        <div className="space-y-6">
          <ProjectDetailsSection facts={detailFacts} />
          <ContractorNotes notes={contractorNotes} />
          {belowNotes}
          <SectionSurface>
            <p className="text-sm text-neutral-900">
              No scope snapshot was saved for this review. Use the suggestions
              below to see what this contractor proposed.
            </p>
          </SectionSurface>
        </div>
      ) : view === "submitted" ? (
        <div className="space-y-6">
          {snapshot.ai_summary ? (
            <ScopeSummary
              summary={snapshot.ai_summary}
              embedded={embedded}
              plain={!embedded}
            />
          ) : null}
          <ProjectDetailsSection facts={detailFacts} />
          <ContractorNotes notes={contractorNotes} />
          {belowNotes}
          <SubmittedScopeList
            snapshot={snapshot}
            projectId={projectId}
            suggestionsById={suggestionsById}
            onUpdated={onUpdated}
            estimateDisplay={submittedEstimateDisplay}
            detailItemIds={detailItemIds}
          />
        </div>
      ) : (
        <div className="space-y-6">
          {currentSummary ? (
            <ScopeSummary
              summary={currentSummary}
              embedded={embedded}
              plain={!embedded}
            />
          ) : null}
          <ProjectDetailsSection facts={detailFacts} />
          <ContractorNotes notes={contractorNotes} />
          {belowNotes}
          <CurrentScopeList
            items={currentItems}
            estimateDisplay={currentEstimateDisplay}
            detailItemIds={detailItemIds}
          />
        </div>
      )}
    </section>
  );
}
