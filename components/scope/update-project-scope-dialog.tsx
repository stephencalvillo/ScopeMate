"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { ScopeCategoryLabel } from "@/components/scope/scope-category-label";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import type { AiScopeItem } from "@/types";

type Step = "edit" | "scanning" | "review";

type Suggestion = AiScopeItem & { key: string; selected: boolean };

/**
 * Edits the project summary. When `scanForNewItems` is given, saving also
 * asks the AI what new work the edit adds and lets the homeowner confirm and
 * edit those items before they join the scope list.
 */
export function UpdateProjectScopeDialog({
  summary,
  open,
  onOpenChange,
  onUpdate,
  title = "Edit summary",
  actionLabel = "Save",
  scanForNewItems,
  onAddItems,
}: {
  summary: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUpdate: (updatedSummary: string) => void | Promise<void>;
  title?: string;
  actionLabel?: string;
  scanForNewItems?: (
    previousSummary: string,
    updatedSummary: string
  ) => Promise<AiScopeItem[]>;
  onAddItems?: (items: AiScopeItem[]) => Promise<void>;
}) {
  const [draft, setDraft] = useState(summary);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [step, setStep] = useState<Step>("edit");
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const wasOpen = useRef(false);
  const openRef = useRef(open);

  useEffect(() => {
    openRef.current = open;
    // Reset only when the dialog opens: saving changes `summary` while the
    // dialog is still showing the review step.
    if (open && !wasOpen.current) {
      setDraft(summary);
      setSaving(false);
      setError(null);
      setStep("edit");
      setSuggestions([]);
    }
    wasOpen.current = open;
  }, [open, summary]);

  const trimmedDraft = draft.trim();
  const hasChanges =
    trimmedDraft.length > 0 && trimmedDraft !== summary.trim();

  async function handleUpdate() {
    if (!hasChanges || saving) return;
    const previousSummary = summary.trim();
    setSaving(true);
    setError(null);
    try {
      await onUpdate(trimmedDraft);
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Could not save your summary."
      );
      setSaving(false);
      return;
    }
    setSaving(false);

    if (!scanForNewItems || !onAddItems) {
      onOpenChange(false);
      return;
    }

    setStep("scanning");
    try {
      const found = await scanForNewItems(previousSummary, trimmedDraft);
      if (!openRef.current) return;
      if (found.length === 0) {
        onOpenChange(false);
        return;
      }
      setSuggestions(
        found.map((item, index) => ({
          ...item,
          key: `${index}-${item.text}`,
          selected: true,
        }))
      );
      setStep("review");
    } catch (caught) {
      // The summary is already saved; a failed scan just skips the review.
      console.error("Summary scan failed:", caught);
      if (openRef.current) onOpenChange(false);
    }
  }

  const selected = suggestions.filter((item) => item.selected);
  const canAdd =
    selected.length > 0 && selected.every((item) => item.text.trim().length > 0);

  async function handleAdd() {
    if (!onAddItems || !canAdd || saving) return;
    setSaving(true);
    setError(null);
    try {
      await onAddItems(
        selected.map((item) => ({
          category: item.category,
          text: item.text.trim(),
          priority: item.priority,
          needs_verification: item.needs_verification,
        }))
      );
      onOpenChange(false);
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Could not add those items."
      );
    } finally {
      setSaving(false);
    }
  }

  function updateSuggestion(key: string, patch: Partial<Suggestion>) {
    setSuggestions((current) =>
      current.map((item) => (item.key === key ? { ...item, ...patch } : item))
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        {step === "edit" ? (
          <>
            <DialogHeader>
              <DialogTitle>{title}</DialogTitle>
            </DialogHeader>

            <Textarea
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              className="min-h-40 text-base"
              placeholder="Describe your project goals and key details..."
              disabled={saving}
            />

            {error ? <p className="text-sm text-red-600">{error}</p> : null}

            <div className="flex justify-end pt-2">
              <Button
                type="button"
                disabled={!hasChanges || saving}
                onClick={() => void handleUpdate()}
              >
                {saving ? "Saving..." : actionLabel}
              </Button>
            </div>
          </>
        ) : null}

        {step === "scanning" ? (
          <>
            <DialogHeader>
              <DialogTitle>Summary saved</DialogTitle>
              <DialogDescription>
                Checking your edit for new scope.
              </DialogDescription>
            </DialogHeader>
            <div className="flex items-center gap-3 py-4 text-sm text-neutral-900">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
              Looking for work your edit adds...
            </div>
          </>
        ) : null}

        {step === "review" ? (
          <>
            <DialogHeader>
              <DialogTitle>New scope from your edit</DialogTitle>
              <DialogDescription>
                Your edit adds this work. Choose what to add to your scope list,
                and change any line first.
              </DialogDescription>
            </DialogHeader>

            <ul className="divide-y divide-black border border-black">
              {suggestions.map((item) => {
                const inputId = `summary-scan-${item.key}`;
                return (
                  <li key={item.key} className="flex gap-3 p-3">
                    <input
                      type="checkbox"
                      checked={item.selected}
                      onChange={(event) =>
                        updateSuggestion(item.key, {
                          selected: event.target.checked,
                        })
                      }
                      disabled={saving}
                      aria-label={`Add "${item.text}"`}
                      className="mt-0.5 h-4 w-4 shrink-0 rounded-none accent-neutral-900"
                    />
                    <div className="min-w-0 flex-1 space-y-2">
                      <label htmlFor={inputId} className="block">
                        <ScopeCategoryLabel
                          category={item.category}
                          labelClassName="text-sm font-bold text-neutral-900"
                        />
                      </label>
                      <Textarea
                        id={inputId}
                        value={item.text}
                        onChange={(event) =>
                          updateSuggestion(item.key, {
                            text: event.target.value,
                          })
                        }
                        disabled={saving || !item.selected}
                        rows={2}
                        className="min-h-0 resize-none px-3 py-2 text-base field-sizing-content"
                      />
                    </div>
                  </li>
                );
              })}
            </ul>

            {error ? <p className="pt-2 text-sm text-red-600">{error}</p> : null}

            <div className="flex flex-wrap justify-end gap-3 pt-4">
              <Button
                type="button"
                variant="secondary"
                disabled={saving}
                onClick={() => onOpenChange(false)}
              >
                Skip
              </Button>
              <Button
                type="button"
                disabled={!canAdd || saving}
                onClick={() => void handleAdd()}
              >
                {saving
                  ? "Adding..."
                  : `Add ${selected.length} ${
                      selected.length === 1 ? "item" : "items"
                    }`}
              </Button>
            </div>
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
