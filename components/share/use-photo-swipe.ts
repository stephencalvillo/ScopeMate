import { useEffect, useLayoutEffect, useRef } from "react";

/** How far a finger moves before we decide it's a swipe, not a tap. */
const START_DISTANCE = 8;
/** A slow drag has to cross this share of the width to change photo. */
const CHANGE_RATIO = 0.25;
/** A quick flick only has to move this far. */
const FLICK_DISTANCE = 30;
const FLICK_SPEED = 0.4;
const SLIDE_MS = 220;

/**
 * Lets a finger drag a strip of photos left and right. The strip follows the
 * finger, then slides to the next photo or back into place.
 */
export function usePhotoSwipe({
  enabled,
  index,
  onChange,
}: {
  enabled: boolean;
  index: number;
  onChange: (step: 1 | -1) => void;
}) {
  const stripRef = useRef<HTMLDivElement>(null);
  const onChangeRef = useRef(onChange);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  // The new photo is already in the middle, so the strip goes back to zero.
  useLayoutEffect(() => {
    const strip = stripRef.current;
    if (!strip) return;
    strip.style.transition = "none";
    strip.style.transform = "";
  }, [index]);

  useEffect(() => {
    const strip = stripRef.current;
    if (!enabled || !strip) return;

    let start: { x: number; y: number; time: number } | null = null;
    let distance = 0;
    let swiping = false;
    let slideTimer: number | undefined;

    function slideTo(transform: string, done?: () => void) {
      const still = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;
      strip!.style.transition = still
        ? "none"
        : `transform ${SLIDE_MS}ms ease-out`;
      strip!.style.transform = transform;
      slideTimer = window.setTimeout(
        () => {
          slideTimer = undefined;
          done?.();
        },
        still ? 0 : SLIDE_MS
      );
    }

    function reset() {
      if (swiping) slideTo("translateX(0)");
      start = null;
      swiping = false;
    }

    function onTouchStart(event: TouchEvent) {
      // Leave pinching, and moving around a zoomed-in photo, to the browser.
      const zoomed = (window.visualViewport?.scale ?? 1) > 1.01;
      if (event.touches.length !== 1 || zoomed) {
        reset();
        return;
      }
      if (slideTimer !== undefined) return;
      const touch = event.touches[0];
      start = { x: touch.clientX, y: touch.clientY, time: event.timeStamp };
      distance = 0;
      swiping = false;
    }

    function onTouchMove(event: TouchEvent) {
      if (!start) return;
      const touch = event.touches[0];
      const dx = touch.clientX - start.x;
      const dy = touch.clientY - start.y;

      if (!swiping) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) < START_DISTANCE) return;
        if (Math.abs(dy) > Math.abs(dx)) {
          start = null;
          return;
        }
        swiping = true;
      }

      if (event.cancelable) event.preventDefault();
      distance = dx;
      strip!.style.transition = "none";
      strip!.style.transform = `translateX(${dx}px)`;
    }

    function onTouchEnd(event: TouchEvent) {
      if (!start || !swiping) {
        start = null;
        return;
      }
      const speed =
        Math.abs(distance) / Math.max(1, event.timeStamp - start.time);
      const changes =
        Math.abs(distance) > strip!.clientWidth * CHANGE_RATIO ||
        (Math.abs(distance) > FLICK_DISTANCE && speed > FLICK_SPEED);

      if (!changes) {
        reset();
        return;
      }
      start = null;
      swiping = false;
      const step = distance < 0 ? 1 : -1;
      slideTo(`translateX(${step * -100}%)`, () => onChangeRef.current(step));
    }

    strip.addEventListener("touchstart", onTouchStart, { passive: true });
    // Not passive: stops the browser going back a page during a swipe.
    strip.addEventListener("touchmove", onTouchMove, { passive: false });
    strip.addEventListener("touchend", onTouchEnd);
    strip.addEventListener("touchcancel", reset);
    return () => {
      window.clearTimeout(slideTimer);
      strip.removeEventListener("touchstart", onTouchStart);
      strip.removeEventListener("touchmove", onTouchMove);
      strip.removeEventListener("touchend", onTouchEnd);
      strip.removeEventListener("touchcancel", reset);
    };
  }, [enabled]);

  return stripRef;
}
