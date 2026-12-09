"use client";

import { useEffect, useState } from "react";
import { CTAButton } from "@/components/marketing/cta-button";
import { cn } from "@/lib/utils";

const HEADER_HEIGHT_PX = 64;
const FALLBACK_SCROLL_PX = 120;

/**
 * Header "Get Started" that stays hidden at the top of the page and slides in
 * once the hero's own call to action has scrolled under the header. Pages
 * without a hero CTA reveal it after a short scroll instead.
 */
export function HeaderGetStarted() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const heroCta = document.querySelector<HTMLElement>("[data-hero-cta]");

    if (heroCta) {
      const observer = new IntersectionObserver(
        ([entry]) => {
          if (!entry) {
            return;
          }
          setVisible(
            !entry.isIntersecting &&
              entry.boundingClientRect.top < HEADER_HEIGHT_PX,
          );
        },
        { rootMargin: `-${HEADER_HEIGHT_PX}px 0px 0px 0px` },
      );
      observer.observe(heroCta);
      return () => observer.disconnect();
    }

    function update() {
      setVisible(window.scrollY > FALLBACK_SCROLL_PX);
    }
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  return (
    <div
      inert={!visible}
      className={cn(
        "grid transition-[grid-template-columns,opacity,margin] duration-300 ease-out motion-reduce:transition-none",
        visible
          ? "ml-0 grid-cols-[1fr] opacity-100"
          : "-ml-2 grid-cols-[0fr] opacity-0",
      )}
    >
      <div className="min-w-0 overflow-hidden p-1 -m-1">
        <CTAButton
          href="/homeowners/signup"
          size="sm"
          className="whitespace-nowrap"
        >
          Get Started
        </CTAButton>
      </div>
    </div>
  );
}
