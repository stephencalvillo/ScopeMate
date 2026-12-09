"use client";

import { cn } from "@/lib/utils";

export type GetStartedRole = "homeowner" | "contractor";

export function GetStartedRoleToggle({
  value,
  onChange,
}: {
  value: GetStartedRole;
  onChange: (role: GetStartedRole) => void;
}) {
  return (
    <div
      className="grid grid-cols-2 gap-1 rounded-none border border-black bg-white p-1"
      role="tablist"
      aria-label="Choose your path"
    >
      {(
        [
          { id: "homeowner", label: "Homeowner" },
          { id: "contractor", label: "Contractor" },
        ] as const
      ).map((option) => {
        const selected = value === option.id;

        return (
          <button
            key={option.id}
            type="button"
            role="tab"
            aria-selected={selected}
            className={cn(
              "rounded-none px-4 py-2.5 text-sm font-bold transition-colors",
              selected
                ? "bg-neutral-900 text-white"
                : "text-neutral-900 hover:bg-neutral-100"
            )}
            onClick={() => onChange(option.id)}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
