"use client";

import { Info } from "lucide-react";
import { PROPOSAL_DISCLAIMER } from "@/lib/estimates/money";

/**
 * On phones the note lines up with the start of the row (the nearest `relative`
 * parent) so it can't run past the edge of the screen.
 */
export function ProposalDisclaimerInfo() {
  return (
    <span className="group/info inline-flex shrink-0 md:relative">
      <button
        type="button"
        className="inline-flex rounded-none text-neutral-900 transition-colors hover:text-neutral-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-400 focus-visible:ring-offset-2"
        aria-label={PROPOSAL_DISCLAIMER}
      >
        <Info className="h-4 w-4" aria-hidden />
      </button>
      <span
        role="tooltip"
        className="pointer-events-none absolute left-0 top-full z-10 mt-2 w-56 md:left-1/2 md:-translate-x-1/2 rounded-none border border-[var(--border)] bg-white px-3 py-2 text-left text-xs leading-relaxed text-neutral-900 opacity-0 shadow-[4px_4px_0_0_#000] transition-opacity group-hover/info:opacity-100 group-focus-within/info:opacity-100"
      >
        {PROPOSAL_DISCLAIMER}
      </span>
    </span>
  );
}
