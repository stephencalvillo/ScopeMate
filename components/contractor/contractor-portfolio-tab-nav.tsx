"use client";

import { cn, horizontalScrollTabsClassName } from "@/lib/utils";

export type ContractorPortfolioTabId = "active" | "in-review" | "history";

const TABS: Array<{
  id: ContractorPortfolioTabId;
  label: string;
  countKey: "active" | "inReview" | "history";
}> = [
  { id: "active", label: "Active projects", countKey: "active" },
  { id: "in-review", label: "In review", countKey: "inReview" },
  { id: "history", label: "History", countKey: "history" },
];

export function ContractorPortfolioTabNav({
  activeTab,
  counts,
  onTabChange,
}: {
  activeTab: ContractorPortfolioTabId;
  counts: { active: number; inReview: number; history: number };
  onTabChange: (tab: ContractorPortfolioTabId) => void;
}) {
  return (
    <div
      className={cn(horizontalScrollTabsClassName, "border-b border-[var(--blueprint-line)]")}
    >
      <nav
        className="flex w-max gap-6"
        aria-label="Contractor projects"
      >
        {TABS.map((tab) => {
          const count = counts[tab.countKey];
          const isActive = activeTab === tab.id;

          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onTabChange(tab.id)}
              className={cn(
                "flex h-11 shrink-0 items-center gap-2 whitespace-nowrap border-b-[3px] pt-[3px] text-sm text-neutral-900 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--ring)]",
                isActive
                  ? "border-black font-bold"
                  : "border-transparent font-medium hover:border-neutral-300"
              )}
            >
              <span>{tab.label}</span>
              {count > 0 ? (
                <span className="inline-flex h-5 min-w-5 items-center justify-center bg-neutral-100 px-1 text-xs font-semibold tabular-nums text-neutral-900">
                  {count}
                </span>
              ) : null}
            </button>
          );
        })}
      </nav>
    </div>
  );
}
