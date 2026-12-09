"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";

const STORAGE_KEY = "scopemate-disclaimer-dismissed";

export function DisclaimerBanner() {
  const [dismissed, setDismissed] = useState<boolean | null>(null);

  useEffect(() => {
    setDismissed(localStorage.getItem(STORAGE_KEY) === "true");
  }, []);

  function handleDismiss() {
    localStorage.setItem(STORAGE_KEY, "true");
    setDismissed(true);
  }

  if (dismissed !== false) {
    return null;
  }

  return (
    <div className="border-b border-black bg-black px-[var(--page-padding-x)] py-2.5 text-sm text-white">
      <div className="flex items-center">
        <div className="flex-1" aria-hidden />
        <p className="text-center">
          ScopeBuddy is a planning tool. It does not provide engineering,
          architectural, permit, or final pricing advice. Contractors are
          responsible for verifying scope and pricing.
        </p>
        <div className="flex flex-1 justify-end">
          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Dismiss disclaimer"
            className="shrink-0 rounded-none p-1 text-white transition-colors hover:bg-white/15 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white"
          >
            <X className="h-4 w-4" aria-hidden />
          </button>
        </div>
      </div>
    </div>
  );
}
