import { useEffect, useRef } from "react";

let leaveOpenEditor: (() => void) | null = null;

/** Closes whichever scope item is open, letting it save what was typed. */
export function closeOpenScopeEditor() {
  const leave = leaveOpenEditor;
  leaveOpenEditor = null;
  leave?.();
}

/**
 * Keeps one scope item open for editing at a time. When another one opens,
 * `onLeave` runs on this one: save what was typed, then close.
 */
export function useExclusiveScopeEditor(open: boolean, onLeave: () => void) {
  const latestOnLeave = useRef(onLeave);

  useEffect(() => {
    latestOnLeave.current = onLeave;
  });

  useEffect(() => {
    if (!open) return;

    closeOpenScopeEditor();
    const leave = () => latestOnLeave.current();
    leaveOpenEditor = leave;

    return () => {
      if (leaveOpenEditor === leave) leaveOpenEditor = null;
    };
  }, [open]);
}
