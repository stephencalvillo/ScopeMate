"use client";

import Link from "next/link";
import { ExternalLink, X } from "lucide-react";
import { ScreenPreviewFrame } from "@/components/admin/screen-preview-frame";
import { StateKindTag } from "@/components/admin/user-flow-map";
import { adminChipClassName } from "@/components/admin/admin-panel-chrome";
import { Button } from "@/components/ui/button";
import type { ScreenCatalogEntry } from "@/lib/admin/screen-catalog";
import {
  getScreenState,
  getScreenStates,
  getStatePreviewPath,
} from "@/lib/admin/screen-states";

export function ScreenPreviewPanel({
  screen,
  stateId,
  onStateChange,
  onClose,
}: {
  screen: ScreenCatalogEntry;
  stateId: string;
  onStateChange: (stateId: string) => void;
  onClose: () => void;
}) {
  const states = getScreenStates(screen.id);
  const state = getScreenState(screen.id, stateId);
  const previewPath = getStatePreviewPath(screen.id, state.id);

  return (
    <aside className="flex h-1/2 w-full min-w-0 shrink-0 flex-col border-t border-[var(--blueprint-line)] bg-white lg:h-full lg:w-1/2 lg:border-t-0 lg:border-l">
      <div className="space-y-3 border-b border-[var(--blueprint-line)] px-5 py-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-bold text-neutral-900">{screen.category}</p>
            <h2 className="mt-1 font-display text-xl tracking-tight text-neutral-900">
              {screen.title}
            </h2>
            <p className="mt-1 text-xs text-neutral-900">
              <code className="rounded-none bg-neutral-100 px-1.5 py-0.5 text-neutral-900">
                {screen.productionPath}
              </code>
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <Button asChild variant="ghost" size="icon">
              <Link
                href={previewPath}
                target="_blank"
                rel="noreferrer"
                aria-label="Open preview in a new tab"
              >
                <ExternalLink className="size-4" />
              </Link>
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={onClose}
              aria-label="Close preview"
            >
              <X className="size-4" />
            </Button>
          </div>
        </div>

        {states.length > 1 ? (
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Screen state">
            {states.map((entry) => (
              <button
                key={entry.id}
                type="button"
                onClick={() => onStateChange(entry.id)}
                aria-pressed={entry.id === state.id}
                className={adminChipClassName(entry.id === state.id)}
              >
                {entry.label}
              </button>
            ))}
          </div>
        ) : null}

        <div className="flex items-start gap-2">
          <StateKindTag kind={state.kind} />
          <p className="text-sm text-neutral-900">
            {state.note || screen.description}
          </p>
        </div>
      </div>

      <div className="min-h-0 flex-1 bg-[var(--background)] p-3 sm:p-4">
        <ScreenPreviewFrame
          previewPath={previewPath}
          title={`${screen.title}: ${state.label}`}
          className="h-full"
          iframeClassName="h-full"
        />
      </div>
    </aside>
  );
}
