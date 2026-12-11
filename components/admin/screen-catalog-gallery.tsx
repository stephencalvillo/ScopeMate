"use client";

import { useEffect, useMemo, useState } from "react";
import { GridBackground } from "@/components/marketing/grid-background";
import { ScreenFlowMap } from "@/components/admin/screen-flow-map";
import { ScreenPreviewPanel } from "@/components/admin/screen-preview-panel";
import { StateKindTag, UserFlowMap } from "@/components/admin/user-flow-map";
import { adminChipClassName } from "@/components/admin/admin-panel-chrome";
import {
  getScreenById,
  type ScreenAudience,
  type ScreenCatalogEntry,
} from "@/lib/admin/screen-catalog";
import { DEFAULT_STATE_ID, getScreenStates } from "@/lib/admin/screen-states";
import {
  getFlowsByAudience,
  getStatesWithoutFlow,
  type UserFlowStep,
} from "@/lib/admin/user-flows";
import { cn } from "@/lib/utils";

type View = "flows" | "screens";

type Selection = {
  screenId: string;
  stateId: string;
  /** The flow step that opened the preview, so it stays highlighted. */
  stepId: string | null;
};

export function ScreenCatalogGallery({
  audience,
  screens,
}: {
  audience: ScreenAudience;
  screens: ScreenCatalogEntry[];
}) {
  const flows = useMemo(() => getFlowsByAudience(audience), [audience]);
  const uncovered = useMemo(() => getStatesWithoutFlow(audience), [audience]);
  const [view, setView] = useState<View>(
    flows.length > 0 ? "flows" : "screens",
  );
  const [flowId, setFlowId] = useState(flows[0]?.id ?? null);
  const [selection, setSelection] = useState<Selection | null>(null);

  const flow = flows.find((entry) => entry.id === flowId) ?? null;
  const selectedScreen = selection ? getScreenById(selection.screenId) : null;
  const stateCount = useMemo(
    () =>
      screens.reduce(
        (sum, screen) => sum + getScreenStates(screen.id).length,
        0,
      ),
    [screens],
  );

  useEffect(() => {
    if (!selection) return;

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setSelection(null);
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selection]);

  function selectStep(step: UserFlowStep) {
    setSelection((current) =>
      current?.stepId === step.id
        ? null
        : { screenId: step.screenId, stateId: step.stateId, stepId: step.id },
    );
  }

  function selectScreen(screen: ScreenCatalogEntry) {
    setSelection((current) =>
      current?.screenId === screen.id && !current.stepId
        ? null
        : { screenId: screen.id, stateId: DEFAULT_STATE_ID, stepId: null },
    );
  }

  return (
    <div className="flex h-full min-h-0 flex-col lg:flex-row">
      <section
        className={cn(
          "relative flex min-h-0 min-w-0 flex-col",
          selectedScreen ? "h-1/2 w-full lg:h-full lg:w-1/2" : "h-full w-full",
        )}
      >
        <GridBackground fade="none" layers="minimal" />

        <div className="relative z-10 flex flex-wrap items-center gap-3 border-b border-[var(--blueprint-line)] bg-white px-6 py-3 sm:px-8">
          <div className="flex gap-1.5" role="tablist">
            {(
              [
                ["flows", `User flows (${flows.length})`],
                [
                  "screens",
                  `All screens (${screens.length} screens, ${stateCount} states)`,
                ],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={view === id}
                onClick={() => {
                  setView(id);
                  setSelection(null);
                }}
                className={adminChipClassName(view === id)}
              >
                {label}
              </button>
            ))}
          </div>

          {view === "flows" ? (
            <>
              <div
                className="flex flex-wrap gap-1.5"
                role="tablist"
                aria-label="Flow"
              >
                {flows.map((entry) => (
                  <button
                    key={entry.id}
                    type="button"
                    role="tab"
                    aria-selected={entry.id === flowId}
                    onClick={() => {
                      setFlowId(entry.id);
                      setSelection(null);
                    }}
                    className={adminChipClassName(entry.id === flowId)}
                  >
                    {entry.title}
                  </button>
                ))}
              </div>
            </>
          ) : null}
        </div>

        <div className="relative z-10 min-h-0 flex-1 overflow-auto p-6 sm:p-8">
          {view === "flows" && flow ? (
            <div className="space-y-8">
              <p className="max-w-2xl text-sm text-neutral-900">
                {flow.description} Click a step to preview it. Lower rows are
                branches and edge cases.
              </p>
              <UserFlowMap
                flow={flow}
                selectedStepId={selection?.stepId ?? null}
                onSelect={selectStep}
              />
              {uncovered.length > 0 ? (
                <div className="max-w-3xl space-y-2 border-t border-[var(--blueprint-line)] pt-6">
                  <p className="text-sm font-bold text-neutral-900">
                    States not in any flow yet
                  </p>
                  <ul className="flex flex-wrap gap-1.5">
                    {uncovered.map(({ screenId, state }) => (
                      <li key={`${screenId}:${state.id}`}>
                        <button
                          type="button"
                          onClick={() =>
                            setSelection({
                              screenId,
                              stateId: state.id,
                              stepId: null,
                            })
                          }
                          className={cn(
                            adminChipClassName(false),
                            "flex items-center gap-1.5",
                          )}
                        >
                          <StateKindTag kind={state.kind} />
                          {getScreenById(screenId)?.title}: {state.label}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>
          ) : screens.length > 0 ? (
            <ScreenFlowMap
              audience={audience}
              screens={screens}
              selectedId={
                selection && !selection.stepId ? selection.screenId : null
              }
              onSelect={selectScreen}
            />
          ) : (
            <p className="text-sm text-neutral-900">
              No screens configured for this audience yet.
            </p>
          )}
        </div>
      </section>

      {selection && selectedScreen ? (
        <ScreenPreviewPanel
          screen={selectedScreen}
          stateId={selection.stateId}
          onStateChange={(stateId) =>
            setSelection((current) =>
              current ? { ...current, stateId, stepId: null } : current,
            )
          }
          onClose={() => setSelection(null)}
        />
      ) : null}
    </div>
  );
}
