"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  getFooterLogoStrokeTotalMs,
  ScopeBuddyLogoDraw,
} from "@/components/marketing/scopemate-logo-draw";

const footerNavLinks = [
  { label: "Homeowners", href: "/homeowners" },
  { label: "Contractors", href: "/contractors" },
  { label: "About", href: "/" },
  { label: "Contact", href: "mailto:hello@scopebuddy.ai" },
] as const;

export function MarketingFooter() {
  const year = new Date().getFullYear();
  const footerRef = useRef<HTMLElement>(null);
  const [strokeActive, setStrokeActive] = useState(false);
  const [fillVisible, setFillVisible] = useState(false);

  useEffect(() => {
    const footer = footerRef.current;
    if (!footer) {
      return;
    }

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    if (prefersReducedMotion) {
      setFillVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setStrokeActive(true);
          observer.disconnect();
        }
      },
      { threshold: 0.2 },
    );

    observer.observe(footer);

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!strokeActive) {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      setFillVisible(true);
    }, getFooterLogoStrokeTotalMs());

    return () => window.clearTimeout(timeoutId);
  }, [strokeActive]);

  return (
    <footer
      ref={footerRef}
      className="relative overflow-hidden bg-black text-white"
      style={
        {
          "--blueprint-rail-color": "var(--blueprint-line-inverse)",
        } as React.CSSProperties
      }
    >
      <div
        className="blueprint-footer-grid pointer-events-none absolute inset-0"
        aria-hidden
      />
      <div className="blueprint-rails" aria-hidden />

      <div className="relative z-10 mx-auto flex min-h-[15rem] max-w-[var(--blueprint-content-width)] flex-col sm:min-h-[20rem] md:min-h-[26.5rem]">
        <div className="flex flex-col gap-4 px-[var(--page-padding-x)] pt-8 font-display text-xs text-white/55 sm:flex-row sm:items-center sm:justify-between md:pt-10">
          <p className="shrink-0">© {year} ScopeBuddy. All rights reserved.</p>
          <nav
            aria-label="Footer"
            className="flex flex-wrap items-center gap-x-5 gap-y-2"
          >
            {footerNavLinks.map((link) => (
              <Link
                key={link.label}
                href={link.href}
                className="text-white/55 underline decoration-solid underline-offset-[3px] transition-colors duration-300 ease-in-out hover:text-white"
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>

        <Link
          href="/"
          aria-label="ScopeBuddy home"
          className="blueprint-footer-wordmark mt-auto block w-full translate-y-[15%] px-[var(--page-padding-x)] md:px-0"
        >
          <ScopeBuddyLogoDraw
            fullWidth
            strokeActive={strokeActive}
            fillVisible={fillVisible}
            className="text-white"
          />
        </Link>
      </div>
    </footer>
  );
}
