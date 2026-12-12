"use client";

import { useEffect, useRef, useState } from "react";
import { Pencil, Sparkles, Trash2 } from "lucide-react";
import { ProjectCoverPlaceholder } from "@/components/project/project-cover-placeholder";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

const HERO_DESCRIBE_TEXT =
  "We want to remodel our kitchen — new cabinets, quartz countertops, and better lighting. The layout feels cramped and we'd love a bigger island.";

const HERO_SCOPE_ITEMS = [
  "Remove existing cabinets and countertops",
  "Install new shaker-style cabinets",
  "Install quartz countertops with undermount sink",
  "Extend island and add seating overhang",
  "Add recessed lighting and under-cabinet LEDs",
  "Patch, prime and paint walls and ceiling",
] as const;

const HERO_PHASE_DURATIONS_MS = [4500, 5000, 4200] as const;
const TYPEWRITER_INTERVAL_MS = 18;
const SCOPE_ITEM_STAGGER_MS = 300;
const SCOPE_ITEMS_START_DELAY_MS = 250;
const ESTIMATE_CONTENT_DELAY_MS = 200;
const ESTIMATE_BUTTON_PRESS_DELAY_MS = 1200;
const ESTIMATE_BUTTON_PRESS_DURATION_MS = 150;
const ESTIMATE_SPARKLE_DURATION_MS = 700;

const HERO_SPARKLES = [
  { angle: -95, distance: 24, variant: "diamond" as const },
  { angle: -68, distance: 32, variant: "star" as const },
  { angle: -38, distance: 26, variant: "diamond" as const },
  { angle: -8, distance: 30, variant: "star" as const },
  { angle: 22, distance: 28, variant: "diamond" as const },
  { angle: 52, distance: 34, variant: "star" as const },
  { angle: 82, distance: 26, variant: "diamond" as const },
  { angle: 118, distance: 32, variant: "star" as const },
  { angle: 152, distance: 28, variant: "diamond" as const },
  { angle: 188, distance: 30, variant: "star" as const },
  { angle: 218, distance: 34, variant: "diamond" as const },
  { angle: 248, distance: 26, variant: "star" as const },
] as const;

function PreviewShell({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Card
      className={cn(
        "relative h-full overflow-hidden rounded-none border border-black bg-white shadow-[8px_8px_0_0_#000]",
        className
      )}
    >
      <CardContent className="relative h-full p-4 md:p-5">{children}</CardContent>
    </Card>
  );
}

function useTypewriter(
  text: string,
  isActive: boolean,
  onComplete?: () => void
) {
  const [displayedText, setDisplayedText] = useState("");
  const onCompleteRef = useRef(onComplete);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    if (!isActive) {
      setDisplayedText("");
      return;
    }

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (prefersReducedMotion) {
      setDisplayedText(text);
      onCompleteRef.current?.();
      return;
    }

    setDisplayedText("");
    let index = 0;
    const intervalId = window.setInterval(() => {
      index += 1;
      setDisplayedText(text.slice(0, index));

      if (index >= text.length) {
        window.clearInterval(intervalId);
        onCompleteRef.current?.();
      }
    }, TYPEWRITER_INTERVAL_MS);

    return () => window.clearInterval(intervalId);
  }, [isActive, text]);

  return displayedText;
}

function useStaggeredReveal(
  itemCount: number,
  isActive: boolean,
  startDelayMs: number,
  staggerMs: number
) {
  const [visibleCount, setVisibleCount] = useState(0);

  useEffect(() => {
    if (!isActive) {
      setVisibleCount(0);
      return;
    }

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (prefersReducedMotion) {
      setVisibleCount(itemCount);
      return;
    }

    setVisibleCount(0);

    const timeoutIds = Array.from({ length: itemCount }, (_, index) =>
      window.setTimeout(() => {
        setVisibleCount(index + 1);
      }, startDelayMs + index * staggerMs)
    );

    return () => {
      timeoutIds.forEach((timeoutId) => window.clearTimeout(timeoutId));
    };
  }, [isActive, itemCount, startDelayMs, staggerMs]);

  return visibleCount;
}

function SceneContentLayer({
  isActive,
  children,
}: {
  isActive: boolean;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "absolute inset-0 motion-safe:transition-opacity motion-safe:duration-300 motion-safe:ease-out",
        isActive ? "opacity-100" : "pointer-events-none opacity-0"
      )}
      aria-hidden={!isActive}
    >
      {children}
    </div>
  );
}

function HeroDescribeContent({
  isActive,
  onTypingComplete,
}: {
  isActive: boolean;
  onTypingComplete?: () => void;
}) {
  const displayedText = useTypewriter(
    HERO_DESCRIBE_TEXT,
    isActive,
    onTypingComplete
  );

  return (
    <SceneContentLayer isActive={isActive}>
      <div className="flex h-full min-h-0 flex-col">
        <p className="mb-3 shrink-0 text-xs font-bold text-neutral-900">
          New project
        </p>
        <Textarea
          readOnly
          value={displayedText}
          className={cn(
            "min-h-32 flex-1 resize-none bg-white text-sm leading-relaxed transition-colors duration-300",
            displayedText.length > 0
              ? "border-[var(--blueprint-blue)]"
              : "border-[var(--border)]"
          )}
          aria-hidden
        />
        <Button
          type="button"
          variant="wireframe"
          className="mt-4 w-full shrink-0 pointer-events-none"
          tabIndex={-1}
          aria-hidden
        >
          <Sparkles className="h-4 w-4" />
          Create your scope
        </Button>
      </div>
    </SceneContentLayer>
  );
}

function HeroScopeContent({ isActive }: { isActive: boolean }) {
  const visibleCount = useStaggeredReveal(
    HERO_SCOPE_ITEMS.length,
    isActive,
    SCOPE_ITEMS_START_DELAY_MS,
    SCOPE_ITEM_STAGGER_MS
  );

  return (
    <SceneContentLayer isActive={isActive}>
      <div className="space-y-1.5 text-left md:space-y-2">
        <div className="flex items-center justify-start gap-2 pb-1.5 text-left text-xs font-bold text-neutral-900 md:pb-2">
          <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--accent)] text-[var(--accent-foreground)]">
            ✦
          </span>
          Scope of work
        </div>
        {HERO_SCOPE_ITEMS.map((item, index) => (
          <div
            key={item}
            className={cn(
              "flex items-center gap-2 rounded-none bg-neutral-50 px-3 py-1 motion-safe:transition-all motion-safe:duration-300 motion-safe:ease-out",
              index < visibleCount
                ? "translate-y-0 opacity-100"
                : "pointer-events-none translate-y-2 opacity-0"
            )}
            aria-hidden={index >= visibleCount}
          >
            <span className="min-w-0 flex-1 truncate text-left text-sm text-neutral-900">
              {item}
            </span>
            <div
              className="flex shrink-0 items-center gap-1.5 text-neutral-900"
              aria-hidden
            >
              <Pencil className="h-3.5 w-3.5" />
              <Trash2 className="h-3.5 w-3.5" />
            </div>
          </div>
        ))}
      </div>
    </SceneContentLayer>
  );
}

function SparkleBurst({ active }: { active: boolean }) {
  if (!active) {
    return null;
  }

  return (
    <div
      className="pointer-events-none absolute left-1/2 top-1/2 z-10 h-0 w-0 overflow-visible"
      aria-hidden
    >
      {HERO_SPARKLES.map((sparkle, index) => {
        const radians = (sparkle.angle * Math.PI) / 180;
        const x = Math.cos(radians) * sparkle.distance;
        const y = Math.sin(radians) * sparkle.distance;

        return (
          <span
            key={`${sparkle.angle}-${sparkle.distance}`}
            className="hero-sparkle absolute left-0 top-0"
            style={
              {
                "--sparkle-x": `${x}px`,
                "--sparkle-y": `${y}px`,
                animationDelay: `${index * 30}ms`,
              } as React.CSSProperties
            }
          >
            {sparkle.variant === "star" ? (
              <span className="block text-[10px] leading-none text-[var(--blueprint-blue)]">
                ✦
              </span>
            ) : (
              <span className="block h-1.5 w-1.5 rotate-45 rounded-none bg-[var(--accent)] shadow-[0_0_4px_rgb(31_79_209/0.55)]" />
            )}
          </span>
        );
      })}
    </div>
  );
}

function useEstimatePreviewAnimation(isActive: boolean) {
  const [contentVisible, setContentVisible] = useState(false);
  const [buttonPressed, setButtonPressed] = useState(false);
  const [sparklesVisible, setSparklesVisible] = useState(false);

  useEffect(() => {
    if (!isActive) {
      setContentVisible(false);
      setButtonPressed(false);
      setSparklesVisible(false);
      return;
    }

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (prefersReducedMotion) {
      setContentVisible(true);
      return;
    }

    setContentVisible(false);
    setButtonPressed(false);
    setSparklesVisible(false);

    const contentTimeoutId = window.setTimeout(() => {
      setContentVisible(true);
    }, ESTIMATE_CONTENT_DELAY_MS);

    const pressStartId = window.setTimeout(() => {
      setButtonPressed(true);
      setSparklesVisible(true);
    }, ESTIMATE_BUTTON_PRESS_DELAY_MS);

    const pressEndId = window.setTimeout(() => {
      setButtonPressed(false);
    }, ESTIMATE_BUTTON_PRESS_DELAY_MS + ESTIMATE_BUTTON_PRESS_DURATION_MS);

    const sparklesEndId = window.setTimeout(() => {
      setSparklesVisible(false);
    }, ESTIMATE_BUTTON_PRESS_DELAY_MS + ESTIMATE_SPARKLE_DURATION_MS);

    return () => {
      window.clearTimeout(contentTimeoutId);
      window.clearTimeout(pressStartId);
      window.clearTimeout(pressEndId);
      window.clearTimeout(sparklesEndId);
    };
  }, [isActive]);

  return { contentVisible, buttonPressed, sparklesVisible };
}

function HeroEstimateContent({ isActive }: { isActive: boolean }) {
  const { contentVisible, buttonPressed, sparklesVisible } =
    useEstimatePreviewAnimation(isActive);

  return (
    <SceneContentLayer isActive={isActive}>
      <div
        className={cn(
          "flex h-full flex-col items-center justify-center text-center motion-safe:transition-transform motion-safe:duration-500 motion-safe:ease-out",
          contentVisible ? "scale-100" : "scale-90"
        )}
      >
        <p className="text-xs font-bold text-neutral-900">
          Contractor proposal
        </p>
        <p className="mt-2 font-display text-xl tracking-tight text-neutral-900">
          Riverview Builders
        </p>
        <p className="mt-2 font-display text-5xl tracking-tight text-neutral-900 md:text-[3.25rem] md:leading-none">
          $42,800
        </p>
        <div className="relative mt-4 inline-flex">
          <SparkleBurst active={sparklesVisible} />
          <Button
            type="button"
            variant="wireframe"
            className={cn(
              "pointer-events-none motion-safe:transition-transform motion-safe:duration-150",
              buttonPressed && "scale-90 translate-y-px"
            )}
            tabIndex={-1}
            aria-hidden
          >
            Accept estimate
          </Button>
        </div>
        <p className="mt-3 text-sm text-neutral-900">Kitchen remodel</p>
      </div>
    </SceneContentLayer>
  );
}

export function HeroProductPreview() {
  const [phase, setPhase] = useState(0);
  useEffect(() => {
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (prefersReducedMotion) {
      const intervalId = window.setInterval(() => {
        setPhase((current) => (current + 1) % 3);
      }, 5000);

      return () => window.clearInterval(intervalId);
    }

    const timeoutId = window.setTimeout(() => {
      setPhase((current) => (current + 1) % 3);
    }, HERO_PHASE_DURATIONS_MS[phase]);

    return () => window.clearTimeout(timeoutId);
  }, [phase]);

  return (
    <div
      className="pointer-events-none mx-auto w-full max-w-lg origin-bottom scale-[1.08] md:max-w-2xl md:scale-110"
      aria-hidden
    >
      {/* The whole card stays inside the hero so its button is never cut off.
          The top margin makes room for the scale-up above, which grows the
          preview upward from its bottom edge, so it never runs into the CTAs. */}
      <div className="mt-8 pb-10 md:mt-12 md:pb-14">
        {/* The house's ground line sits on the preview card's top edge. */}
        <ProjectCoverPlaceholder
          transparent
          animated
          className="-mb-px block h-16 w-full sm:h-20 md:h-24"
        />
        <div className="relative h-[19rem] md:h-[21rem]">
          <PreviewShell>
            <div className="relative h-full">
              <HeroDescribeContent
                isActive={phase === 0}
              />
              <HeroScopeContent isActive={phase === 1} />
              <HeroEstimateContent isActive={phase === 2} />
            </div>
          </PreviewShell>
        </div>
      </div>
    </div>
  );
}
