"use client";

import { useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@clerk/nextjs";
import { isSessionCookieStale } from "@/lib/navigation/session-cookie";
import {
  createVisitedPages,
  isSaveRequest,
} from "@/lib/navigation/visited-pages";

/** Longest a tap waits for the sign-in to renew before going ahead anyway. */
const MAX_RENEW_WAIT_MS = 2000;

/** The link a plain click would open in this tab, if it's one of our pages. */
function clickedPageLink(event: MouseEvent) {
  if (
    event.defaultPrevented ||
    event.button !== 0 ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey ||
    !(event.target instanceof Element)
  ) {
    return null;
  }
  const link = event.target.closest<HTMLAnchorElement>("a[href]");
  if (!link || link.hasAttribute("download")) return null;
  if (link.target && link.target !== "_self") return null;
  if (link.origin !== window.location.origin) return null;
  // Same page: a jump link or a tab, nothing to load.
  if (link.pathname === window.location.pathname) return null;
  return link;
}

/**
 * Keeps moving between pages free of loading screens:
 * - renews an expired sign-in before a tapped link opens, so the server
 *   recognizes the visitor the first time;
 * - refreshes a kept page (see `staleTimes` in next.config) if something was
 *   saved after it was loaded.
 */
export function SmoothNavigation() {
  const pathname = usePathname();
  const router = useRouter();
  const { getToken, isSignedIn } = useAuth();
  const visitedPages = useRef(createVisitedPages());

  useEffect(() => {
    if (visitedPages.current.recordVisit(pathname, performance.now())) {
      router.refresh();
    }
  }, [pathname, router]);

  useEffect(() => {
    const originalFetch = window.fetch;

    const watchedFetch: typeof window.fetch = async (input, init) => {
      const response = await originalFetch.call(window, input, init);
      const url = new URL(
        input instanceof Request ? input.url : input,
        window.location.href
      );
      const method =
        init?.method ?? (input instanceof Request ? input.method : "GET");
      if (response.ok && isSaveRequest(url, method, window.location.origin)) {
        visitedPages.current.recordChange(performance.now());
      }
      return response;
    };

    window.fetch = watchedFetch;
    return () => {
      if (window.fetch === watchedFetch) window.fetch = originalFetch;
    };
  }, []);

  useEffect(() => {
    if (!isSignedIn) return;
    let replaying = false;
    let renewing = false;

    async function renewThenOpen(link: HTMLAnchorElement) {
      renewing = true;
      try {
        await Promise.race([
          getToken({ skipCache: true }),
          new Promise((resolve) => setTimeout(resolve, MAX_RENEW_WAIT_MS)),
        ]);
      } catch {
        // Offline or signed out elsewhere: the page itself handles it.
      }
      renewing = false;
      if (!link.isConnected) return;
      replaying = true;
      link.click();
      replaying = false;
    }

    function onClick(event: MouseEvent) {
      if (replaying) return;
      const link = clickedPageLink(event);
      if (!link || !isSessionCookieStale(document.cookie, Date.now())) return;
      event.preventDefault();
      event.stopPropagation();
      if (!renewing) void renewThenOpen(link);
    }

    window.addEventListener("click", onClick, true);
    return () => window.removeEventListener("click", onClick, true);
  }, [getToken, isSignedIn]);

  return null;
}
