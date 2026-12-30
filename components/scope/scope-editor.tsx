"use client";

import { useCallback, useEffect, useState } from "react";
import { ConfirmShareSummary } from "@/components/review/confirm-share-summary";
import { useRouter } from "next/navigation";
import { useAuth } from "@clerk/nextjs";
import { useProjectDetailPath } from "@/lib/project/use-project-detail-path";
import { GenerateScopeButton } from "@/components/scope/generate-scope-button";
import {
  FollowUpQuestionsPanel,
  useFollowUpConfirmStep,
} from "@/components/follow-up/follow-up-questions-panel";
import { MockupsSection } from "@/components/mockups/mockups-section";
import { PhotoUploadSection } from "@/components/photos/photo-upload-section";
import {
  ProjectShareLastStepActions,
  useProjectShareCopy,
} from "@/components/project/project-share-ui";
import {
  ReviewConfirmSteps,
  type ReviewConfirmStepItem,
} from "@/components/review/review-confirm-steps";
import { ScopeCategoryFilter } from "@/components/scope/scope-category-filter";
import {
  PageSection,
  SectionSurface,
  dividedSectionClassName,
} from "@/components/layout/page-section";
import {
  ScopeGeneratingLoader,
  UPDATE_SCOPE_STEPS,
} from "@/components/scope/scope-generating-loader";
import { ScopeCategoryGroup } from "@/components/scope/scope-category-group";
import { closeOpenScopeEditor } from "@/components/scope/use-exclusive-scope-editor";
import { ScopeItemAddField } from "@/components/scope/scope-item-add-field";
import { ScopeListTextIndent } from "@/components/scope/scope-item-content";
import { ScopeItemRow } from "@/components/scope/scope-item-row";
import { ScopeSummary } from "@/components/scope/scope-summary";
import { UpdateProjectScopeDialog } from "@/components/scope/update-project-scope-dialog";
import { Button } from "@/components/ui/button";
import { Sparkles } from "lucide-react";
import { usesCreationWalkthrough } from "@/lib/project/creation-walkthrough";
import { markCreationCompleteClient } from "@/lib/project/creation-complete-client";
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
import type { ProjectPhotoWithUrl } from "@/lib/phase2/client";
import type { AiScopeItem, ProjectWithScope, ScopeItem } from "@/types";

export function ScopeEditor({
  project,
  autoGenerate = false,
  persistScopeItems = true,
  onGeneratingChange,
  onCreationComplete,
}: {
  project: ProjectWithScope;
  autoGenerate?: boolean;
  persistScopeItems?: boolean;
  onGeneratingChange?: (generating: boolean) => void;
  onCreationComplete?: () => void;
}) {
  const router = useRouter();
  const { getToken, isSignedIn } = useAuth();
  const projectPath = useProjectDetailPath(project.id);
  const [summary, setSummary] = useState(project.ai_summary);
  const [items, setItems] = useState(project.scope_items);
  const [isGenerating, setIsGenerating] = useState(
    autoGenerate && project.scope_items.length === 0 && !project.ai_summary
  );
  const [updatedSummary, setUpdatedSummary] = useState<string | undefined>();
  const [updateDialogOpen, setUpdateDialogOpen] = useState(false);
  const [generateError, setGenerateError] = useState<string | null>(null);
  const [categoryFilter, setCategoryFilter] = useState("all");

  useEffect(() => {
    setSummary(project.ai_summary);
    setItems(project.scope_items);
  }, [project.ai_summary, project.scope_items]);

  useEffect(() => {
    onGeneratingChange?.(isGenerating);
  }, [isGenerating, onGeneratingChange]);

  const hasScope = items.length > 0 || Boolean(summary);
  const isUpdatingScope = Boolean(updatedSummary);
  const useConfirmSteps = hasScope && usesCreationWalkthrough(project);
  const groupedItems = groupScopeItemsByCategory(
    useConfirmSteps ? withoutAnswerDerivedScopeItems(items) : items
  );
  const categoriesInScope = groupedItems.map((group) => group.category);
  const filteredGroups =
    categoryFilter === "all"
      ? groupedItems
      : groupedItems.filter((group) => group.category === categoryFilter);

  useEffect(() => {
    if (
      categoryFilter !== "all" &&
      !categoriesInScope.includes(categoryFilter)
    ) {
      setCategoryFilter("all");
    }
  }, [categoriesInScope, categoryFilter]);

  const handleGenerated = useCallback(
    (payload: { ai_summary: string; scope_items: ScopeItem[] }) => {
      setSummary(payload.ai_summary);
      setItems(payload.scope_items);
      setIsGenerating(false);
      setUpdatedSummary(undefined);
      setGenerateError(null);
      router.replace(projectPath);
      router.refresh();
    },
    [projectPath, router]
  );

  const handleGenerateError = useCallback(
    (message: string) => {
      setIsGenerating(false);
      setUpdatedSummary(undefined);
      setGenerateError(message);
      router.replace(projectPath);
    },
    [projectPath, router]
  );

  const handleUpdateScope = useCallback((nextSummary: string) => {
    setGenerateError(null);
    setUpdatedSummary(nextSummary);
    setIsGenerating(true);
  }, []);

  const handleSaveSummary = useCallback(
    async (nextSummary: string) => {
      if (!persistScopeItems) {
        setSummary(nextSummary);
        return;
      }

      await updateProjectSummaryClient(
        project.id,
        nextSummary,
        isSignedIn ? getToken : undefined
      );
      setSummary(nextSummary);
      setGenerateError(null);
    },
    [getToken, isSignedIn, persistScopeItems, project.id]
  );

  const handleScanSummary = useCallback(
    (previousSummary: string, nextSummary: string) =>
      scanSummaryEditClient(
        project.id,
        { previousSummary, updatedSummary: nextSummary },
        isSignedIn ? getToken : undefined
      ),
    [getToken, isSignedIn, project.id]
  );

  const handleAddScannedItems = useCallback(
    async (newItems: AiScopeItem[]) => {
      const created = await createScopeItemsClient(
        project.id,
        newItems,
        isSignedIn ? getToken : undefined
      );
      setItems((current) => [...current, ...created]);
    },
    [getToken, isSignedIn, project.id]
  );

  if (isGenerating) {
    return (
      <ScopeGeneratingLoader
        projectId={project.id}
        updatedSummary={updatedSummary}
        steps={isUpdatingScope ? UPDATE_SCOPE_STEPS : undefined}
        helperText={
          isUpdatingScope
            ? "ScopeBuddy is updating your scope list from your summary."
            : undefined
        }
        onComplete={handleGenerated}
        onError={handleGenerateError}
      />
    );
  }

  return (
    <div className="space-y-8">
      {summary ? (
        <UpdateProjectScopeDialog
          summary={summary}
          open={updateDialogOpen}
          onOpenChange={setUpdateDialogOpen}
          onUpdate={
            useConfirmSteps ? handleSaveSummary : handleUpdateScope
          }
          title={useConfirmSteps ? "Edit summary" : "Update project scope"}
          actionLabel={useConfirmSteps ? "Save" : "Update"}
          scanForNewItems={
            useConfirmSteps && persistScopeItems ? handleScanSummary : undefined
          }
          onAddItems={
            useConfirmSteps && persistScopeItems
              ? handleAddScannedItems
              : undefined
          }
        />
      ) : null}

      {useConfirmSteps ? (
        <NewProjectConfirmSteps
          project={project}
          summary={summary}
          generateError={generateError}
          groupedItems={filteredGroups}
          persistScopeItems={persistScopeItems}
          scopeGroups={groupedItems}
          categoriesInScope={categoriesInScope}
          categoryFilter={categoryFilter}
          onCategoryFilterChange={setCategoryFilter}
          onUpdateItem={(updated) =>
            setItems((current) =>
              current.map((entry) => (entry.id === updated.id ? updated : entry))
            )
          }
          onCreateItem={(created) =>
            setItems((current) => [...current, created])
          }
          onRemoveItem={(itemId) =>
            setItems((current) => current.filter((entry) => entry.id !== itemId))
          }
          onRestoreItem={(item) =>
            setItems((current) => restoreScopeItem(current, item))
          }
          onOpenUpdateDialog={() => setUpdateDialogOpen(true)}
          onCreationComplete={onCreationComplete}
        />
      ) : (
        <>
          <ScopeSummary
            summary={summary}
            headerAction={
              hasScope ? (
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setUpdateDialogOpen(true)}
                >
                  <Sparkles className="h-4 w-4" />
                  Update project scope
                </Button>
              ) : undefined
            }
          />

          <div className={dividedSectionClassName}>
            <FollowUpQuestionsPanel
              projectId={project.id}
              projectType={project.project_type}
            />
          </div>

          <div className={dividedSectionClassName}>
            <PhotoUploadSection projectId={project.id} />
          </div>

          <div className={dividedSectionClassName}>
            <MockupsSection projectId={project.id} layout="section" />
          </div>

          {!hasScope ? (
            <PageSection
              className={dividedSectionClassName}
              title="Turn your description into a scope"
              description="ScopeBuddy will read your description and organize it into clear work items a contractor can review."
            >
              <SectionSurface className="space-y-4">
                {generateError ? (
                  <p className="text-sm text-red-600">{generateError}</p>
                ) : null}
                <GenerateScopeButton
                  projectId={project.id}
                  onGenerated={handleGenerated}
                />
              </SectionSurface>
            </PageSection>
          ) : (
            <PageSection
              className={dividedSectionClassName}
              title="Scope items"
              description="Review or edit items before sharing."
              action={
                <ScopeCategoryFilter
                  categories={categoriesInScope}
                  value={categoryFilter}
                  onChange={setCategoryFilter}
                />
              }
            >
              {generateError ? (
                <p className="text-sm text-red-600">{generateError}</p>
              ) : null}

              <ScopeItemsList
                dividerOnly
                projectId={project.id}
                groups={filteredGroups}
                persist={persistScopeItems}
                onCreated={(created) =>
                  setItems((current) => [...current, created])
                }
                onUpdated={(updated) =>
                  setItems((current) =>
                    current.map((entry) =>
                      entry.id === updated.id ? updated : entry
                    )
                  )
                }
                onRemoved={(itemId) =>
                  setItems((current) =>
                    current.filter((entry) => entry.id !== itemId)
                  )
                }
                onRestore={(item) =>
                  setItems((current) => restoreScopeItem(current, item))
                }
              />
            </PageSection>
          )}
        </>
      )}
    </div>
  );
}

function ScopeItemsList({
  projectId,
  groups,
  persist = true,
  dividerOnly = false,
  onCreated,
  onUpdated,
  onRemoved,
  onRestore,
}: {
  projectId: string;
  groups: ReturnType<typeof groupScopeItemsByCategory>;
  persist?: boolean;
  /** Full-width lines instead of boxes. Not for lists inside a creation step. */
  dividerOnly?: boolean;
  onCreated: (item: ScopeItem) => void;
  onUpdated: (item: ScopeItem) => void;
  onRemoved: (itemId: string) => void;
  onRestore: (item: ScopeItem) => void;
}) {
  const [addingCategory, setAddingCategory] = useState<string | null>(null);

  if (groups.length === 0) {
    return (
      <p className="text-sm text-neutral-900">No items in this category.</p>
    );
  }

  return (
    <div className="space-y-3">
      {groups.map((group) => (
        <ScopeCategoryGroup
          key={group.category}
          dividerOnly={dividerOnly}
          category={group.category}
          itemCount={group.items.length}
          onAddItem={() => {
            closeOpenScopeEditor();
            setAddingCategory(group.category);
          }}
        >
          {group.items.map((item) => (
            <ScopeItemRow
              key={item.id}
              item={item}
              projectId={projectId}
              persist={persist}
              onUpdated={onUpdated}
              onRemoved={onRemoved}
              onRestore={onRestore}
            />
          ))}
          {addingCategory === group.category ? (
            <ScopeListTextIndent>
              <ScopeItemAddField
                projectId={projectId}
                category={group.category}
                persist={persist}
                onCreated={onCreated}
                onCancel={() =>
                  setAddingCategory((current) =>
                    current === group.category ? null : current
                  )
                }
              />
            </ScopeListTextIndent>
          ) : null}
        </ScopeCategoryGroup>
      ))}
    </div>
  );
}

function NewProjectConfirmSteps({
  project,
  summary,
  generateError,
  groupedItems,
  persistScopeItems = true,
  scopeGroups,
  categoriesInScope,
  categoryFilter,
  onCategoryFilterChange,
  onCreateItem,
  onUpdateItem,
  onRemoveItem,
  onRestoreItem,
  onOpenUpdateDialog,
  onCreationComplete,
}: {
  project: ProjectWithScope;
  summary: string | null;
  generateError: string | null;
  groupedItems: ReturnType<typeof groupScopeItemsByCategory>;
  persistScopeItems?: boolean;
  scopeGroups: ReturnType<typeof groupScopeItemsByCategory>;
  categoriesInScope: string[];
  categoryFilter: string;
  onCategoryFilterChange: (value: string) => void;
  onCreateItem: (item: ScopeItem) => void;
  onUpdateItem: (item: ScopeItem) => void;
  onRemoveItem: (itemId: string) => void;
  onRestoreItem: (item: ScopeItem) => void;
  onOpenUpdateDialog: () => void;
  onCreationComplete?: () => void;
}) {
  const { shareSectionTitle, shareDescription } = useProjectShareCopy();
  const { getToken, isSignedIn } = useAuth();
  const followUpStep = useFollowUpConfirmStep(
    project.id,
    project.project_type
  );
  const [confirmedIds, setConfirmedIds] = useState<string[]>([]);
  const [photos, setPhotos] = useState<ProjectPhotoWithUrl[]>([]);
  const handleConfirmedIdsChange = useCallback((ids: string[]) => {
    setConfirmedIds(ids);
  }, []);
  const handlePhotosChange = useCallback((nextPhotos: ProjectPhotoWithUrl[]) => {
    setPhotos(nextPhotos);
  }, []);
  const handleWalkthroughComplete = useCallback(() => {
    void (async () => {
      try {
        const result = await markCreationCompleteClient(
          project.id,
          isSignedIn ? getToken : undefined
        );
        if (result.creation_completed_at) {
          onCreationComplete?.();
        }
      } catch {
        // Stay on the stepper; sharing still finishes creation.
      }
    })();
  }, [getToken, isSignedIn, onCreationComplete, project.id]);
  const summaryConfirmed = confirmedIds.includes("summary");
  const snapshot = (
    <ConfirmShareSummary
      project={project}
      summary={summary}
      showSummary={summaryConfirmed}
      answeredQuestions={followUpStep.answeredQuestions}
      photos={photos}
      scopeGroups={scopeGroups}
      showScope={confirmedIds.includes("scope")}
    />
  );

  const steps: ReviewConfirmStepItem[] = [
    {
      id: "summary",
      title: "Project summary",
      content: summary ? (
        <ScopeSummary summary={summary} embedded />
      ) : (
        <p className="text-sm text-neutral-900">
          No project summary yet.
        </p>
      ),
      confirmStart: (
        <button
          type="button"
          className="text-sm text-neutral-900 underline underline-offset-4 transition-colors hover:text-neutral-900"
          onClick={onOpenUpdateDialog}
        >
          Edit summary
        </button>
      ),
    },
    {
      id: "follow-up",
      title: "Follow-up questions",
      confirmStart: followUpStep.confirmStart,
      confirmHidden: !followUpStep.allAnswered,
      autoConfirm: followUpStep.autoAdvance,
      content: followUpStep.content,
    },
    {
      id: "photos",
      title: "Project photos",
      confirmStart:
        photos.length > 0
          ? undefined
          : ({ confirm }) => (
              <button
                type="button"
                className="text-sm text-neutral-900 underline underline-offset-4 transition-colors hover:text-neutral-900"
                onClick={confirm}
              >
                Skip photos
              </button>
            ),
      confirmHidden: photos.length === 0,
      content: (
        <PhotoUploadSection
          projectId={project.id}
          embedded
          onPhotosChange={handlePhotosChange}
        />
      ),
    },
    {
      id: "mockups",
      title: "Mockups",
      confirmStart: ({ confirm }) => (
        <button
          type="button"
          className="text-sm text-neutral-900 underline underline-offset-4 transition-colors hover:text-neutral-900"
          onClick={confirm}
        >
          Skip mockups
        </button>
      ),
      content: (
        <MockupsSection projectId={project.id} layout="embedded" />
      ),
    },
    {
      id: "scope",
      title: "Scope items",
      description: "Review or edit items before sharing.",
      confirmLabel: "Finish",
      content: (
        <div className="space-y-4">
          <div className="flex justify-start">
            <ScopeCategoryFilter
              categories={categoriesInScope}
              value={categoryFilter}
              onChange={onCategoryFilterChange}
            />
          </div>
          {generateError ? (
            <p className="text-sm text-red-600">{generateError}</p>
          ) : null}
          <ScopeItemsList
            projectId={project.id}
            groups={groupedItems}
            persist={persistScopeItems}
            onCreated={onCreateItem}
            onUpdated={onUpdateItem}
            onRemoved={onRemoveItem}
            onRestore={onRestoreItem}
          />
        </div>
      ),
    },
  ];

  return (
    <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_18rem] lg:items-start lg:gap-8 xl:grid-cols-[minmax(0,1fr)_19rem] xl:gap-10">
      <aside className="mb-6 lg:order-2 lg:mb-0 lg:sticky lg:top-[calc(5.5rem+var(--project-bar-height,0px))] lg:transition-[top] lg:duration-300 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto">
        {snapshot}
      </aside>
      <div className="lg:order-1">
        <ReviewConfirmSteps
          steps={steps}
          confirmLabel="Next"
          onConfirmedIdsChange={handleConfirmedIdsChange}
          onComplete={handleWalkthroughComplete}
          completeFooter={
            <PageSection title={shareSectionTitle} description={shareDescription}>
              <ProjectShareLastStepActions />
            </PageSection>
          }
        />
      </div>
    </div>
  );
}
