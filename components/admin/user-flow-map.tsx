"use client";

import { useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";
import { getScreenById } from "@/lib/admin/screen-catalog";
import {
  SCREEN_STATE_KIND_LABELS,
  getScreenState,
  type ScreenStateKind,
} from "@/lib/admin/screen-states";
import type { UserFlow, UserFlowStep } from "@/lib/admin/user-flows";
import { adminNodeClassName } from "@/components/admin/admin-panel-chrome";
import { cn } from "@/lib/utils";

/** Must match the grid's column gap below (9rem). */
const COLUMN_GAP_PX = 144;

type Box = {
  left: number;
  right: number;
  top: number;
  bottom: number;
  cx: number;
  cy: number;
};

type Connector = {
  id: string;
  d: string;
  label: string;
  labelX: number;
  labelY: number;
  /** Horizontal labels sit above the line; vertical ones beside it. */
  labelPlacement: "above" | "beside";
  active: boolean;
};

const kindStyles: Record<ScreenStateKind, string> = {
  main: "bg-neutral-100 text-neutral-900",
  empty: "bg-sky-100 text-sky-900",
  edge: "bg-amber-100 text-amber-900",
  error: "bg-red-100 text-red-900",
  loading: "bg-violet-100 text-violet-900",
};

export function StateKindTag({ kind }: { kind: ScreenStateKind }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center px-1.5 py-0.5 text-[11px] font-bold leading-4",
        kindStyles[kind]
      )}
    >
      {SCREEN_STATE_KIND_LABELS[kind]}
    </span>
  );
}

function toBox(rect: DOMRect, origin: DOMRect): Box {
  const left = rect.left - origin.left;
  const top = rect.top - origin.top;
  return {
    left,
    right: rect.right - origin.left,
    top,
    bottom: rect.bottom - origin.top,
    cx: left + rect.width / 2,
    cy: top + rect.height / 2,
  };
}

function connectorGeometry(from: Box, to: Box) {
  const sameRow = Math.abs(from.cy - to.cy) < 8;
  const sameColumn = Math.abs(from.cx - to.cx) < 8;
  const targetToRight = to.left >= from.right - 4;
  const targetBelow = to.top >= from.bottom - 4;
  const targetAbove = to.bottom <= from.top + 4;

  if (sameRow && targetToRight) {
    return {
      d: `M ${from.right} ${from.cy} H ${to.left}`,
      labelX: (from.right + to.left) / 2,
      labelY: from.cy,
      labelPlacement: "above" as const,
    };
  }

  if (sameColumn && (targetBelow || targetAbove)) {
    const startY = targetBelow ? from.bottom : from.top;
    const endY = targetBelow ? to.top : to.bottom;
    return {
      d: `M ${from.cx} ${startY} V ${endY}`,
      labelX: from.cx,
      labelY: (startY + endY) / 2,
      labelPlacement: "beside" as const,
    };
  }

  if (targetToRight) {
    // Leave the source on its own side, then run along the target's row so
    // the label has the whole gap to sit in.
    const railX = to.left - COLUMN_GAP_PX + 16;
    const d = targetBelow
      ? `M ${from.cx} ${from.bottom} V ${(from.bottom + to.top) / 2} H ${railX} V ${to.cy} H ${to.left}`
      : `M ${from.right} ${from.cy} H ${railX} V ${to.cy} H ${to.left}`;
    return {
      d,
      labelX: (railX + to.left) / 2,
      labelY: to.cy,
      labelPlacement: "above" as const,
    };
  }

  if (targetAbove) {
    const railY = (to.bottom + from.top) / 2;
    return {
      d: `M ${from.cx} ${from.top} V ${railY} H ${to.cx} V ${to.bottom}`,
      labelX: from.cx,
      labelY: (from.top + railY) / 2,
      labelPlacement: "beside" as const,
    };
  }

  const railY = (from.bottom + to.top) / 2;
  return {
    d: `M ${from.cx} ${from.bottom} V ${railY} H ${to.cx} V ${to.top}`,
    labelX: to.cx,
    labelY: (railY + to.top) / 2,
    labelPlacement: "beside" as const,
  };
}

export function UserFlowMap({
  flow,
  selectedStepId,
  onSelect,
}: {
  flow: UserFlow;
  selectedStepId: string | null;
  onSelect: (step: UserFlowStep) => void;
}) {
  const mapRef = useRef<HTMLDivElement>(null);
  const nodeRefs = useRef(new Map<string, HTMLButtonElement>());
  const [connectors, setConnectors] = useState<Connector[]>([]);

  const columnCount = useMemo(
    () => flow.steps.reduce((max, entry) => Math.max(max, entry.column), 0) + 1,
    [flow.steps]
  );
  const rowCount = useMemo(
    () => flow.steps.reduce((max, entry) => Math.max(max, entry.row), 0) + 1,
    [flow.steps]
  );

  const measure = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;
    const origin = map.getBoundingClientRect();

    setConnectors(
      flow.edges.flatMap((entry) => {
        const fromEl = nodeRefs.current.get(entry.from);
        const toEl = nodeRefs.current.get(entry.to);
        if (!fromEl || !toEl) return [];

        const geometry = connectorGeometry(
          toBox(fromEl.getBoundingClientRect(), origin),
          toBox(toEl.getBoundingClientRect(), origin)
        );

        return [
          {
            id: `${entry.from}-${entry.to}`,
            label: entry.label,
            active:
              selectedStepId === entry.from || selectedStepId === entry.to,
            ...geometry,
          },
        ];
      })
    );
  }, [flow.edges, selectedStepId]);

  useLayoutEffect(() => {
    measure();
    const map = mapRef.current;
    if (!map) return;
    const observer = new ResizeObserver(() => measure());
    observer.observe(map);
    return () => observer.disconnect();
  }, [measure]);

  const markerId = `user-flow-arrow-${flow.id}`;

  return (
    <div ref={mapRef} className="relative inline-block min-w-max">
      <svg
        className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
        aria-hidden
      >
        <defs>
          {[false, true].map((active) => (
            <marker
              key={String(active)}
              id={active ? `${markerId}-active` : markerId}
              markerWidth="8"
              markerHeight="8"
              refX="7"
              refY="4"
              orient="auto"
              markerUnits="userSpaceOnUse"
            >
              <path
                d="M 0 0.5 L 7 4 L 0 7.5 Z"
                fill={active ? "#171717" : "#a3a3a3"}
              />
            </marker>
          ))}
        </defs>
        {connectors.map((connector) => (
          <path
            key={connector.id}
            d={connector.d}
            fill="none"
            stroke={connector.active ? "#171717" : "#a3a3a3"}
            strokeWidth="1.5"
            markerEnd={`url(#${connector.active ? `${markerId}-active` : markerId})`}
          />
        ))}
      </svg>

      {connectors.map((connector) => (
        <span
          key={`${connector.id}-label`}
          className={cn(
            "pointer-events-none absolute z-20 max-w-[8.5rem] bg-[var(--background)] px-1 text-xs leading-4 text-neutral-900",
            connector.labelPlacement === "above"
              ? "-translate-x-1/2 -translate-y-[calc(100%+4px)] text-center"
              : "translate-x-2 -translate-y-1/2",
            connector.active && "font-bold"
          )}
          style={{ left: connector.labelX, top: connector.labelY }}
        >
          {connector.label}
        </span>
      ))}

      <div
        className="inline-grid gap-x-36 gap-y-20"
        style={{
          gridTemplateColumns: `repeat(${columnCount}, 12rem)`,
          gridTemplateRows: `repeat(${rowCount}, auto)`,
        }}
      >
        {flow.steps.map((entry) => {
          const screen = getScreenById(entry.screenId);
          if (!screen) return null;
          const state = getScreenState(entry.screenId, entry.stateId);
          const selected = selectedStepId === entry.id;
          const crossesAudience = screen.audience !== flow.audience;

          return (
            <button
              key={entry.id}
              type="button"
              ref={(element) => {
                if (element) nodeRefs.current.set(entry.id, element);
                else nodeRefs.current.delete(entry.id);
              }}
              onClick={() => onSelect(entry)}
              aria-pressed={selected}
              style={{ gridColumn: entry.column + 1, gridRow: entry.row + 1 }}
              className={cn(adminNodeClassName(selected), "gap-1.5")}
            >
              <span className="flex flex-wrap items-center gap-1.5">
                <StateKindTag kind={state.kind} />
                {crossesAudience ? (
                  <span className="text-[11px] font-bold leading-4 text-neutral-900">
                    {screen.audience === "homeowner" ? "Homeowner" : "Contractor"} screen
                  </span>
                ) : null}
              </span>
              <span className="text-sm font-bold leading-5 text-neutral-900">
                {screen.title}
              </span>
              <span className="text-sm leading-5 text-neutral-900">
                {state.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
