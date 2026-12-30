"use client";

import { useRef, type KeyboardEvent, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import {
  parseOwnerProjectTab,
  type OwnerProjectTab,
} from "@/lib/project/owner-project-tabs";
import { cn } from "@/lib/utils";

const TABS: { id: OwnerProjectTab; label: string }[] = [
  { id: "details", label: "Details" },
  { id: "estimates", label: "Estimates" },
  { id: "activity", label: "Activity" },
];

export function OwnerProjectTabs({
  estimateCount,
  needsReplyCount,
  panels,
}: {
  estimateCount: number;
  /** Contractor questions and suggestions waiting on the homeowner. */
  needsReplyCount: number;
  panels: Record<OwnerProjectTab, ReactNode>;
}) {
  const searchParams = useSearchParams();
  const activeTab = parseOwnerProjectTab(searchParams.get("tab"));
  const tabRefs = useRef<Partial<Record<OwnerProjectTab, HTMLButtonElement>>>(
    {}
  );

  function selectTab(tab: OwnerProjectTab) {
    const params = new URLSearchParams(searchParams.toString());
    if (tab === "details") params.delete("tab");
    else params.set("tab", tab);
    const query = params.toString();
    // Next keeps useSearchParams in step with this, without reloading the page.
    window.history.replaceState(
      null,
      "",
      `${window.location.pathname}${query ? `?${query}` : ""}`
    );
  }

  function onKeyDown(event: KeyboardEvent) {
    const step =
      event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const index = TABS.findIndex((tab) => tab.id === activeTab);
    const next = TABS[(index + step + TABS.length) % TABS.length].id;
    selectTab(next);
    tabRefs.current[next]?.focus();
  }

  return (
    <div className="space-y-8">
      <div
        role="tablist"
        aria-label="Project sections"
        onKeyDown={onKeyDown}
        className="-mx-[var(--page-padding-x)] flex gap-6 border-b border-[var(--blueprint-line)] px-[var(--page-padding-x)]"
      >
        {TABS.map(({ id, label }) => {
          const isActive = id === activeTab;
          const count =
            id === "estimates"
              ? estimateCount
              : id === "activity"
                ? needsReplyCount
                : 0;

          return (
            <button
              key={id}
              ref={(node) => {
                if (node) tabRefs.current[id] = node;
              }}
              type="button"
              role="tab"
              id={`project-tab-${id}`}
              aria-controls={`project-panel-${id}`}
              aria-selected={isActive}
              tabIndex={isActive ? 0 : -1}
              onClick={() => selectTab(id)}
              className={cn(
                "flex h-11 items-center gap-2 border-b-[3px] pt-[3px] text-sm text-neutral-900 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--ring)]",
                isActive
                  ? "border-black font-bold"
                  : "border-transparent font-medium hover:border-neutral-300"
              )}
            >
              {label}
              {count > 0 ? (
                <span
                  className={cn(
                    "inline-flex h-5 min-w-5 items-center justify-center px-1 text-xs font-semibold tabular-nums",
                    id === "activity"
                      ? "bg-red-600 text-white"
                      : "bg-neutral-100 text-neutral-900"
                  )}
                >
                  {count}
                  {id === "activity" ? (
                    <span className="sr-only"> waiting for your reply</span>
                  ) : null}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      {/* All panels stay mounted, so uploads and edits survive a tab change. */}
      {TABS.map(({ id }) => (
        <div
          key={id}
          role="tabpanel"
          id={`project-panel-${id}`}
          aria-labelledby={`project-tab-${id}`}
          hidden={id !== activeTab}
        >
          {panels[id]}
        </div>
      ))}
    </div>
  );
}
