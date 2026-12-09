"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { howItWorksIcons } from "@/components/marketing/how-it-works-icons";
import { HowItWorksPreviewFrame } from "@/components/marketing/how-it-works-preview-backdrop";
import { HowItWorksStepPreview } from "@/components/marketing/how-it-works-step-preview";
import { cn } from "@/lib/utils";

type HowItWorksStep = {
  title: string;
  description: string;
};

type HowItWorksScrollSectionProps = {
  title: string;
  steps: readonly HowItWorksStep[];
};

// Viewport-heights of scroll needed to advance each step after the section pins.
const STEP_SCROLL_VH = 80;
const MARKETING_HEADER_HEIGHT_PX = 64;
const PEEK_TOP_PADDING_PX = 32;
const CENTER_TRANSITION_MS = 500;

function getScrollSectionHeight(stepCount: number) {
  return 100 + Math.max(stepCount - 1, 0) * STEP_SCROLL_VH;
}

function getStepFromProgress(progress: number, stepCount: number) {
  if (stepCount <= 1) {
    return 0;
  }

  const slice = 1 / stepCount;
  return Math.min(stepCount - 1, Math.floor((progress + slice / 2) / slice));
}

export function HowItWorksScrollSection({
  title,
  steps,
}: HowItWorksScrollSectionProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const stickyRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const activeStepRef = useRef(0);
  const isPinnedRef = useRef(false);
  const isSettledRef = useRef(false);
  const settleBaselineRef = useRef(0);
  const [activeStep, setActiveStep] = useState(0);
  const [isPinned, setIsPinned] = useState(false);
  const [centerOffset, setCenterOffset] = useState(0);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const activePreviewRef = useRef<HTMLDivElement>(null);
  const [previewHeight, setPreviewHeight] = useState<number | null>(null);

  // The preview frame follows the active step's natural height.
  useLayoutEffect(() => {
    const preview = activePreviewRef.current;
    if (!preview) {
      return;
    }

    const update = () => setPreviewHeight(preview.offsetHeight);
    update();

    const resizeObserver = new ResizeObserver(update);
    resizeObserver.observe(preview);

    return () => resizeObserver.disconnect();
  }, [activeStep]);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    function updatePreference() {
      setPrefersReducedMotion(mediaQuery.matches);
    }

    updatePreference();
    mediaQuery.addEventListener("change", updatePreference);

    return () => mediaQuery.removeEventListener("change", updatePreference);
  }, []);

  const measureCenterOffset = useCallback(() => {
    const sticky = stickyRef.current;
    const content = contentRef.current;
    if (!sticky || !content) {
      return 0;
    }

    return Math.max(
      0,
      (sticky.clientHeight - content.offsetHeight) / 2 - PEEK_TOP_PADDING_PX,
    );
  }, []);

  useLayoutEffect(() => {
    function updateCenterOffset() {
      setCenterOffset(measureCenterOffset());
    }

    updateCenterOffset();

    const sticky = stickyRef.current;
    const content = contentRef.current;
    const resizeObserver = new ResizeObserver(updateCenterOffset);

    if (sticky) {
      resizeObserver.observe(sticky);
    }
    if (content) {
      resizeObserver.observe(content);
    }

    window.addEventListener("resize", updateCenterOffset);

    return () => {
      resizeObserver.disconnect();
      window.removeEventListener("resize", updateCenterOffset);
    };
  }, [measureCenterOffset, steps.length]);

  const recordSettleBaseline = useCallback(() => {
    const element = containerRef.current;
    if (!element) {
      return;
    }

    const rect = element.getBoundingClientRect();
    settleBaselineRef.current = Math.max(
      MARKETING_HEADER_HEIGHT_PX - rect.top,
      0,
    );
  }, []);

  const handleCenterTransitionEnd = useCallback(
    (event: React.TransitionEvent<HTMLDivElement>) => {
      if (event.propertyName !== "transform" || !isPinnedRef.current) {
        return;
      }

      isSettledRef.current = true;
      recordSettleBaseline();
    },
    [recordSettleBaseline],
  );

  useEffect(() => {
    const container = containerRef.current;
    if (!container) {
      return;
    }

    let frameId = 0;
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    function updateScrollState() {
      const element = containerRef.current;
      if (!element) {
        return;
      }

      const rect = element.getBoundingClientRect();
      const viewportHeight = window.innerHeight;
      const stickyViewportHeight = viewportHeight - MARKETING_HEADER_HEIGHT_PX;
      const scrollableDistance = element.offsetHeight - stickyViewportHeight;
      const nextPinned = rect.top <= MARKETING_HEADER_HEIGHT_PX;
      const rawScrolled = Math.max(MARKETING_HEADER_HEIGHT_PX - rect.top, 0);

      if (nextPinned !== isPinnedRef.current) {
        isPinnedRef.current = nextPinned;
        setIsPinned(nextPinned);

        if (nextPinned) {
          isSettledRef.current = prefersReducedMotion;
          settleBaselineRef.current = prefersReducedMotion ? rawScrolled : 0;

          if (prefersReducedMotion) {
            recordSettleBaseline();
          }
        } else {
          isSettledRef.current = false;
          settleBaselineRef.current = 0;
        }
      }

      if (scrollableDistance <= 0) {
        if (activeStepRef.current !== 0) {
          activeStepRef.current = 0;
          setActiveStep(0);
        }
        return;
      }

      let nextStep = 0;

      if (nextPinned && isSettledRef.current) {
        const stepScrollRange = Math.max(
          scrollableDistance - settleBaselineRef.current,
          1,
        );
        const scrolled = Math.min(
          Math.max(rawScrolled - settleBaselineRef.current, 0),
          stepScrollRange,
        );
        const progress = scrolled / stepScrollRange;
        nextStep = getStepFromProgress(progress, steps.length);
      }

      if (nextStep !== activeStepRef.current) {
        activeStepRef.current = nextStep;
        setActiveStep(nextStep);
      }
    }

    function scheduleUpdate() {
      cancelAnimationFrame(frameId);
      frameId = requestAnimationFrame(updateScrollState);
    }

    scheduleUpdate();
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate);

    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
    };
  }, [recordSettleBaseline, steps.length]);

  const scrollToStep = useCallback(
    (index: number) => {
      const element = containerRef.current;
      if (!element) {
        return;
      }

      const containerTop = element.getBoundingClientRect().top + window.scrollY;
      const stickyViewportHeight =
        window.innerHeight - MARKETING_HEADER_HEIGHT_PX;
      const scrollableDistance = element.offsetHeight - stickyViewportHeight;
      const baseline = isSettledRef.current ? settleBaselineRef.current : 0;
      const range = Math.max(scrollableDistance - baseline, 1);
      const progress = steps.length > 1 ? index / steps.length : 0;

      window.scrollTo({
        top:
          containerTop -
          MARKETING_HEADER_HEIGHT_PX +
          baseline +
          Math.ceil(progress * range) +
          1,
        behavior: prefersReducedMotion ? "auto" : "smooth",
      });
    },
    [prefersReducedMotion, steps.length],
  );

  const wasPinnedRef = useRef(false);

  useEffect(() => {
    const justPinned = isPinned && !wasPinnedRef.current;
    wasPinnedRef.current = isPinned;

    if (!justPinned) {
      return;
    }

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    if (prefersReducedMotion || centerOffset === 0) {
      isSettledRef.current = true;
      recordSettleBaseline();
      return;
    }

    const timeoutId = window.setTimeout(() => {
      if (isPinnedRef.current && !isSettledRef.current) {
        isSettledRef.current = true;
        recordSettleBaseline();
      }
    }, CENTER_TRANSITION_MS + 50);

    return () => window.clearTimeout(timeoutId);
  }, [centerOffset, isPinned, recordSettleBaseline]);

  return (
    <>
      <section className="relative bg-white md:hidden">
        <div className="mx-auto max-w-6xl">
          <h2 className="border-b border-[var(--blueprint-line)] px-[var(--page-padding-x)] py-10 text-center font-display text-3xl tracking-tight text-neutral-900 text-balance">
            {title}
          </h2>
          <ol className="divide-y divide-[var(--blueprint-line)]">
            {steps.map((step, index) => (
              <li
                key={step.title}
                className="space-y-5 px-[var(--page-padding-x)] py-8"
              >
                <StepCellBody step={step} index={index} isActive />
                <HowItWorksPreviewFrame fit>
                  <HowItWorksStepPreview step={index} />
                </HowItWorksPreviewFrame>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section aria-label={title} className="relative hidden md:block">
        <div
          ref={containerRef}
          style={{ height: `${getScrollSectionHeight(steps.length)}vh` }}
        >
          <div
            ref={stickyRef}
            className="sticky top-16 h-[calc(100dvh-4rem)] bg-white"
          >
            <div
              ref={contentRef}
              onTransitionEnd={handleCenterTransitionEnd}
              className="mx-auto flex h-full w-full max-w-6xl flex-col motion-safe:transition-transform motion-safe:duration-500 motion-safe:ease-in-out"
              style={{
                transform: isPinned
                  ? `translateY(${centerOffset}px)`
                  : "translateY(0)",
              }}
            >
              <div className="flex shrink-0 items-end justify-between gap-6 border-b border-[var(--blueprint-line)] px-10 pb-6 pt-10">
                <h2 className="font-display text-3xl tracking-tight text-neutral-900">
                  {title}
                </h2>
                <p
                  className="font-display text-sm tabular-nums text-[var(--muted)]"
                  aria-hidden
                >
                  {String(activeStep + 1).padStart(2, "0")} /{" "}
                  {String(steps.length).padStart(2, "0")}
                </p>
              </div>

              <div className="grid min-h-0 flex-1 grid-cols-2">
                <ol className="flex min-h-0 flex-col border-r border-[var(--blueprint-line)]">
                  {steps.map((step, index) => {
                    const isActive = index === activeStep;

                    return (
                      <li
                        key={step.title}
                        className="flex min-h-0 flex-1 border-b border-[var(--blueprint-line)] last:border-b-0"
                      >
                        <button
                          type="button"
                          onClick={() => scrollToStep(index)}
                          aria-current={isActive ? "step" : undefined}
                          className={cn(
                            "group relative flex w-full items-center px-10 py-5 text-left transition-colors duration-300 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--ring)]",
                            isActive
                              ? "bg-neutral-50"
                              : "hover:bg-neutral-50/60",
                          )}
                        >
                          <span
                            className={cn(
                              "absolute inset-y-0 left-0 w-1.5 bg-neutral-900 transition-transform duration-300 ease-out origin-top",
                              isActive ? "scale-y-100" : "scale-y-0",
                            )}
                            aria-hidden
                          />
                          <StepCellBody
                            step={step}
                            index={index}
                            isActive={isActive}
                          />
                        </button>
                      </li>
                    );
                  })}
                </ol>

                {/* The whole right cell is a light grid with the step's UI floating on it. */}
                <div className="how-it-works-preview-backdrop flex min-h-0 items-center p-10 lg:p-14">
                  <div className="w-full">
                    <div
                      className="relative motion-safe:transition-[height] motion-safe:duration-300 motion-safe:ease-out"
                      style={
                        previewHeight ? { height: previewHeight } : undefined
                      }
                    >
                      {steps.map((_, index) => {
                        const isActive = index === activeStep;

                        return (
                          <div
                            key={index}
                            ref={isActive ? activePreviewRef : undefined}
                            className={cn(
                              "inset-x-0 top-0 motion-safe:transition-opacity motion-safe:duration-300 motion-safe:ease-out",
                              isActive
                                ? "relative opacity-100"
                                : "pointer-events-none absolute opacity-0",
                            )}
                          >
                            <HowItWorksStepPreview
                              step={index}
                              isActive={isActive}
                            />
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

function StepCellBody({
  step,
  index,
  isActive,
}: {
  step: HowItWorksStep;
  index: number;
  isActive: boolean;
}) {
  return (
    <div className="flex w-full min-w-0 items-start gap-5">
      <span
        className={cn(
          "w-8 shrink-0 pt-0.5 font-display text-sm tabular-nums transition-colors duration-300 ease-out",
          isActive ? "font-bold text-neutral-900" : "text-[var(--muted)]",
        )}
      >
        {String(index + 1).padStart(2, "0")}
      </span>
      <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center bg-neutral-900 text-white">
        {howItWorksIcons[index]}
      </span>
      <div className="min-w-0 flex-1 space-y-1.5">
        <h3 className="font-display text-xl tracking-tight text-neutral-900">
          {step.title}
        </h3>
        <p className="text-base leading-relaxed text-neutral-900">
          {step.description}
        </p>
      </div>
    </div>
  );
}
