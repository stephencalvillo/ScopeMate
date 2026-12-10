"use client";

import { useEffect, useState, type CSSProperties } from "react";

type WireCategory = {
  y: number;
  titleWidth: number;
  rows: number[];
};

/**
 * Wireframe outlines of the scope list (category boxes, icon, title, count and
 * item rows), drawn line by line on a loop while the scope is generated.
 */
const CATEGORIES: WireCategory[] = [
  { y: 1, titleWidth: 72, rows: [196, 148] },
  { y: 93, titleWidth: 96, rows: [220, 172, 124] },
  { y: 205, titleWidth: 60, rows: [184] },
];

const ROW_GAP = 18;
const HEADER_HEIGHT = 34;
const STEP_SECONDS = 0.12;
/** Full loop: draw every line, hold the finished list, fade, then redraw. */
const CYCLE_MS = 6200;

function boxHeight(category: WireCategory) {
  return HEADER_HEIGHT + category.rows.length * ROW_GAP + 10;
}

export function ScopeWireframeDrawing({ className }: { className?: string }) {
  const [cycle, setCycle] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => setCycle((current) => current + 1), CYCLE_MS);
    return () => window.clearInterval(id);
  }, []);

  let order = 0;
  const delay = () =>
    ({ "--wire-delay": `${(order++ * STEP_SECONDS).toFixed(2)}s` }) as CSSProperties;

  return (
    <svg
      key={cycle}
      viewBox="0 0 360 268"
      className={`scope-wire-cycle ${className ?? ""}`}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.25}
      strokeLinecap="square"
      aria-hidden
    >
      {CATEGORIES.map((category) => {
        const height = boxHeight(category);
        const top = category.y;

        return (
          <g key={top}>
            <rect
              className="scope-wire"
              style={delay()}
              x={1}
              y={top}
              width={358}
              height={height}
              pathLength={1}
            />
            <rect
              className="scope-wire"
              style={delay()}
              x={14}
              y={top + 12}
              width={11}
              height={11}
              pathLength={1}
            />
            <line
              className="scope-wire"
              style={delay()}
              x1={33}
              y1={top + 17.5}
              x2={33 + category.titleWidth}
              y2={top + 17.5}
              strokeWidth={2.5}
              pathLength={1}
            />
            <line
              className="scope-wire"
              style={delay()}
              x1={category.titleWidth + 43}
              y1={top + 17.5}
              x2={category.titleWidth + 49}
              y2={top + 17.5}
              pathLength={1}
            />
            <path
              className="scope-wire"
              style={delay()}
              d={`M330 ${top + 15} l4 4 l4 -4`}
              pathLength={1}
            />
            {category.rows.map((width, index) => {
              const rowY = top + HEADER_HEIGHT + 4 + index * ROW_GAP;
              return (
                <g key={index}>
                  <rect
                    className="scope-wire"
                    style={delay()}
                    x={18.5}
                    y={rowY - 1.5}
                    width={3}
                    height={3}
                    pathLength={1}
                  />
                  <line
                    className="scope-wire"
                    style={delay()}
                    x1={33}
                    y1={rowY}
                    x2={33 + width}
                    y2={rowY}
                    pathLength={1}
                  />
                </g>
              );
            })}
          </g>
        );
      })}
    </svg>
  );
}
