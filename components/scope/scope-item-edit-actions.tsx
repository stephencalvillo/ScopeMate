import type { KeyboardEvent } from "react";
import { Button } from "@/components/ui/button";

/** Makes a whole scope row act as its own edit button. */
export function editRowProps(onEdit: () => void) {
  return {
    role: "button",
    tabIndex: 0,
    title: "Edit",
    onClick: onEdit,
    onKeyDown: (event: KeyboardEvent) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      onEdit();
    },
  } as const;
}

/** Enter saves and Escape cancels while typing in a scope item. */
export function editInputKeyHandler(onSave: () => void, onCancel: () => void) {
  return (event: KeyboardEvent) => {
    // Enter can also be confirming a word in an input method editor.
    if (event.nativeEvent.isComposing) return;
    if (event.key === "Enter") {
      event.preventDefault();
      onSave();
    } else if (event.key === "Escape") {
      event.preventDefault();
      onCancel();
    }
  };
}

/** Save and Cancel on the left, Remove on the far right. */
export function ScopeItemEditActions({
  saving,
  onSave,
  onCancel,
  onRemove,
}: {
  saving: boolean;
  onSave: () => void;
  onCancel: () => void;
  onRemove: () => void;
}) {
  return (
    <div className="flex items-center gap-2">
      <Button type="button" size="sm" onClick={onSave} disabled={saving}>
        {saving ? "Saving..." : "Save"}
      </Button>
      <Button type="button" size="sm" variant="ghost" onClick={onCancel}>
        Cancel
      </Button>
      <Button
        type="button"
        size="sm"
        variant="ghost"
        className="ml-auto text-red-600 hover:text-red-700"
        onClick={onRemove}
        disabled={saving}
      >
        Remove
      </Button>
    </div>
  );
}
