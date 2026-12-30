"use client";

import { useState } from "react";
import { Pencil } from "lucide-react";
import { ScopeItemContent } from "@/components/scope/scope-item-content";
import {
  ScopeItemEditActions,
  editInputKeyHandler,
  editRowProps,
} from "@/components/scope/scope-item-edit-actions";
import { ScopeItemShell } from "@/components/scope/scope-item-shell";
import { useExclusiveScopeEditor } from "@/components/scope/use-exclusive-scope-editor";
import { useScopeItemMutations } from "@/components/scope/use-scope-item-mutations";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { hoverRevealOnDesktopClassName, cn } from "@/lib/utils";
import type { ScopeItem, ScopeItemPriority } from "@/types";

export function ScopeItemRow({
  item,
  projectId,
  persist = true,
  onUpdated,
  onRemoved,
  onRestore,
}: {
  item: ScopeItem;
  projectId: string;
  persist?: boolean;
  onUpdated: (item: ScopeItem) => void;
  onRemoved: (itemId: string) => void;
  onRestore: (item: ScopeItem) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(item.text);
  const [priority, setPriority] = useState<ScopeItemPriority>(item.priority);
  const { saveItem, removeItem, saving } = useScopeItemMutations({
    projectId,
    persist,
    onUpdated,
    onRemoved,
    onRestore,
  });

  async function saveChanges() {
    const saved = await saveItem(item, { text, priority });
    if (saved) {
      setEditing(false);
    }
  }

  function cancelEditing() {
    setText(item.text);
    setPriority(item.priority);
    setEditing(false);
  }

  // Opening another item keeps what was typed here. If the save fails, the
  // typed text is still there when this item is opened again.
  useExclusiveScopeEditor(editing, () => {
    if (saving) return;
    const unchanged = text.trim() === item.text.trim() && priority === item.priority;
    if (unchanged || !text.trim()) {
      cancelEditing();
      return;
    }
    setEditing(false);
    void saveItem(item, { text, priority });
  });

  return (
    <ScopeItemShell
      {...(editing ? {} : editRowProps(() => setEditing(true)))}
      interactive={!editing}
      className={
        editing
          ? "py-3"
          : "cursor-pointer pl-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--ring)]"
      }
    >
      {editing ? (
        <div className="space-y-3">
          <Input
            autoFocus
            aria-label="Scope item"
            value={text}
            onChange={(event) => setText(event.target.value)}
            onKeyDown={editInputKeyHandler(
              () => void saveChanges(),
              cancelEditing
            )}
          />
          <Select
            value={priority}
            onValueChange={(value) => setPriority(value as ScopeItemPriority)}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="required">Required</SelectItem>
              <SelectItem value="recommended">Recommended</SelectItem>
              <SelectItem value="optional">Optional</SelectItem>
            </SelectContent>
          </Select>
          <ScopeItemEditActions
            saving={saving}
            onSave={() => void saveChanges()}
            onCancel={cancelEditing}
            onRemove={() => void removeItem(item)}
          />
        </div>
      ) : (
        <ScopeItemContent
          item={saving ? { ...item, text } : item}
          showBullet
          actions={
            <Pencil
              className={cn(
                "h-4 w-4 text-neutral-900 transition-opacity",
                hoverRevealOnDesktopClassName
              )}
              aria-hidden
            />
          }
        />
      )}
    </ScopeItemShell>
  );
}
