"use client";

import { useState } from "react";
import { Pencil } from "lucide-react";
import { InlineSnapshotSuggestion } from "@/components/review/reviewed-scope-snapshot-view";
import { ScopeItemAddField } from "@/components/scope/scope-item-add-field";
import {
  ScopeItemBullet,
  ScopeListTextIndent,
} from "@/components/scope/scope-item-content";
import {
  ScopeItemEditActions,
  editInputKeyHandler,
  editRowProps,
} from "@/components/scope/scope-item-edit-actions";
import {
  closeOpenScopeEditor,
  useExclusiveScopeEditor,
} from "@/components/scope/use-exclusive-scope-editor";
import { useScopeItemMutations } from "@/components/scope/use-scope-item-mutations";
import { Input } from "@/components/ui/input";
import { ScopeCategoryGroup } from "@/components/scope/scope-category-group";
import type {
  AcceptedScopePricing,
  ScopeChangeSinceAccepted,
} from "@/lib/project/accepted-scope";
import {
  compareScopeCategories,
  type ScopeCategoryGroup as ScopeCategoryGroupData,
} from "@/lib/scope/group-by-category";
import { cn, hoverRevealOnDesktopClassName } from "@/lib/utils";
import type { ScopeItem, ScopeSuggestionWithMeta } from "@/types";

/** Set once the homeowner has accepted an estimate. */
export type AcceptedScope = {
  pricing: AcceptedScopePricing;
  openSuggestions: ScopeSuggestionWithMeta[];
  onSuggestionUpdated: () => void;
};

const CHANGE_NOTES: Record<ScopeChangeSinceAccepted, string> = {
  added: "Added after you accepted, so it isn\u2019t in the price",
  changed: "Changed after you accepted, so check the price still fits",
};

/** Adds an empty section for each category that only has suggestions in it. */
function withSuggestedCategories(
  groups: ScopeCategoryGroupData[],
  suggestions: ScopeSuggestionWithMeta[],
) {
  const known = new Set(groups.map((group) => group.category));
  const missing = new Set(
    suggestions
      .map((suggestion) => suggestion.category ?? "other")
      .filter((category) => !known.has(category)),
  );
  if (missing.size === 0) return groups;
  return [
    ...groups,
    ...[...missing].map((category) => ({ category, items: [] })),
  ].sort((a, b) => compareScopeCategories(a.category, b.category));
}

function QuietScopeItem({
  item,
  price,
  change,
  projectId,
  persist,
  onUpdated,
  onRemoved,
  onRestore,
}: {
  item: ScopeItem;
  price?: string;
  change?: ScopeChangeSinceAccepted;
  projectId: string;
  persist: boolean;
  onUpdated: (item: ScopeItem) => void;
  onRemoved: (itemId: string) => void;
  onRestore: (item: ScopeItem) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(item.text);
  const { saveItem, removeItem, saving } = useScopeItemMutations({
    projectId,
    persist,
    onUpdated,
    onRemoved,
    onRestore,
  });

  async function saveChanges() {
    const saved = await saveItem(item, { text, priority: item.priority });
    if (saved) {
      setEditing(false);
    }
  }

  function cancelEditing() {
    setText(item.text);
    setEditing(false);
  }

  // Opening another item keeps what was typed here. If the save fails, the
  // typed text is still there when this item is opened again.
  useExclusiveScopeEditor(editing, () => {
    if (saving) return;
    const unchanged = text.trim() === item.text.trim();
    if (unchanged || !text.trim()) {
      cancelEditing();
      return;
    }
    setEditing(false);
    void saveItem(item, { text, priority: item.priority });
  });

  if (editing) {
    return (
      <div className="space-y-3">
        <Input
          autoFocus
          aria-label="Scope item"
          value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={editInputKeyHandler(
            () => void saveChanges(),
            cancelEditing,
          )}
        />
        <ScopeItemEditActions
          saving={saving}
          onSave={() => void saveChanges()}
          onCancel={cancelEditing}
          onRemove={() => void removeItem(item)}
        />
      </div>
    );
  }

  return (
    <div
      {...editRowProps(() => setEditing(true))}
      className="group -mx-2 flex cursor-pointer items-start gap-3 px-2 py-1 transition-colors hover:bg-neutral-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--ring)]"
    >
      <div className="flex min-w-0 flex-1 items-start gap-2">
        <ScopeItemBullet />
        <div className="min-w-0 flex-1 space-y-1">
          <p className="text-sm leading-6 text-neutral-900">
            {saving ? text : item.text}
          </p>
          {item.needs_verification ? (
            <p className="text-sm text-neutral-900">Contractor must verify</p>
          ) : null}
          {price ? (
            <p className="text-sm font-semibold text-neutral-900">{price}</p>
          ) : null}
          {change ? (
            <p className="text-xs font-semibold text-[var(--blueprint-blue)]">
              {CHANGE_NOTES[change]}
            </p>
          ) : null}
        </div>
      </div>
      <Pencil
        className={cn(
          "mt-1 h-4 w-4 shrink-0 text-neutral-900 transition-opacity",
          hoverRevealOnDesktopClassName,
        )}
        aria-hidden
      />
    </div>
  );
}

export function OwnerScopeList({
  projectId,
  groups,
  persist = true,
  accepted,
  onCreated,
  onUpdated,
  onRemoved,
  onRestore,
}: {
  projectId: string;
  groups: ScopeCategoryGroupData[];
  persist?: boolean;
  accepted?: AcceptedScope;
  onCreated: (item: ScopeItem) => void;
  onUpdated: (item: ScopeItem) => void;
  onRemoved: (itemId: string) => void;
  onRestore: (item: ScopeItem) => void;
}) {
  const [addingCategory, setAddingCategory] = useState<string | null>(null);
  const itemIds = new Set(
    groups.flatMap((group) => group.items.map((item) => item.id)),
  );
  const openSuggestions = accepted?.openSuggestions ?? [];
  const isCommentOnItem = (suggestion: ScopeSuggestionWithMeta) =>
    suggestion.suggestion_type !== "add" &&
    suggestion.target_scope_item_id != null &&
    itemIds.has(suggestion.target_scope_item_id);
  const comments = openSuggestions.filter(isCommentOnItem);
  const sectionSuggestions = openSuggestions.filter(
    (suggestion) => !isCommentOnItem(suggestion),
  );
  const visibleGroups = withSuggestedCategories(groups, sectionSuggestions);
  const pricedBySection = (accepted?.pricing.sectionPrices.size ?? 0) > 0;
  const unlisted = accepted?.pricing.unlisted ?? [];

  const renderSuggestion = (suggestion: ScopeSuggestionWithMeta) => {
    const price = accepted?.pricing.suggestionPrices.get(suggestion.id);
    return (
      <div key={suggestion.id} className="space-y-1">
        <InlineSnapshotSuggestion
          projectId={projectId}
          snapshotSuggestion={suggestion}
          liveSuggestion={suggestion}
          onUpdated={() => accepted?.onSuggestionUpdated()}
        />
        {price ? (
          <p className="text-sm font-semibold text-neutral-900">{price}</p>
        ) : null}
      </div>
    );
  };

  return (
    <section className="space-y-3">
      <h2 className="font-display text-lg text-neutral-900">Scope list</h2>

      {visibleGroups.length === 0 ? (
        <p className="text-sm text-neutral-900">No scope items yet.</p>
      ) : (
        <div className="space-y-3">
          {visibleGroups.map((group) => {
            const suggested = sectionSuggestions.filter(
              (suggestion) =>
                (suggestion.category ?? "other") === group.category,
            );
            return (
              <ScopeCategoryGroup
                key={group.category}
                dividerOnly
                category={group.category}
                itemCount={group.items.length + suggested.length}
                headerAside={
                  pricedBySection ? (
                    <span className="text-sm text-neutral-900">
                      {accepted?.pricing.sectionPrices.get(group.category) ??
                        "No price"}
                    </span>
                  ) : null
                }
                onAddItem={() => {
                  closeOpenScopeEditor();
                  setAddingCategory(group.category);
                }}
              >
                {group.items.map((item) => (
                  <div key={item.id} className="space-y-2">
                    <QuietScopeItem
                      item={item}
                      price={accepted?.pricing.itemPrices.get(item.id)}
                      change={accepted?.pricing.changes.get(item.id)}
                      projectId={projectId}
                      persist={persist}
                      onUpdated={onUpdated}
                      onRemoved={onRemoved}
                      onRestore={onRestore}
                    />
                    {comments
                      .filter(
                        (comment) => comment.target_scope_item_id === item.id,
                      )
                      .map(renderSuggestion)}
                  </div>
                ))}
                {suggested.length > 0 ? (
                  <div
                    className={cn(
                      "space-y-2",
                      group.items.length > 0 &&
                        "mt-4 border-t border-[var(--border)] pt-4",
                    )}
                  >
                    <h3 className="text-xs font-semibold text-neutral-900">
                      Contractor suggestions
                    </h3>
                    {suggested.map(renderSuggestion)}
                  </div>
                ) : null}
                {addingCategory === group.category ? (
                  <ScopeListTextIndent>
                    <ScopeItemAddField
                      projectId={projectId}
                      category={group.category}
                      persist={persist}
                      onCreated={onCreated}
                      onCancel={() =>
                        setAddingCategory((current) =>
                          current === group.category ? null : current,
                        )
                      }
                    />
                  </ScopeListTextIndent>
                ) : null}
              </ScopeCategoryGroup>
            );
          })}
        </div>
      )}
      {unlisted.length > 0 ? (
        <div className="space-y-2 pt-3">
          <h3 className="text-label text-neutral-900">
            Priced, but no longer on your scope list
          </h3>
          <ul className="space-y-2">
            {unlisted.map((entry) => (
              <li
                key={entry.id}
                className="flex items-start justify-between gap-4 text-sm text-neutral-900"
              >
                <span className="min-w-0">{entry.label}</span>
                <span className="shrink-0">{entry.price}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}
