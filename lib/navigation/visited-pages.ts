/**
 * Pages you just left are kept for a short while so going back is instant.
 * This remembers which of them were loaded before your latest change, so they
 * can be refreshed instead of showing the old version.
 */
export function createVisitedPages() {
  const visitedAt = new Map<string, number>();
  let lastChangeAt = -Infinity;

  return {
    /** Records a saved change. `now` must come from one steady clock. */
    recordChange(now: number) {
      lastChangeAt = now;
    },
    /** Records opening a page. True when the kept copy is out of date. */
    recordVisit(path: string, now: number) {
      const previous = visitedAt.get(path);
      const outdated = previous !== undefined && previous <= lastChangeAt;
      // Refreshing one page drops every kept copy.
      if (outdated) visitedAt.clear();
      visitedAt.set(path, now);
      return outdated;
    },
  };
}

/** True for a request that saves something to our own API. */
export function isSaveRequest(url: URL, method: string, origin: string) {
  return (
    url.origin === origin &&
    url.pathname.startsWith("/api/") &&
    !["GET", "HEAD", "OPTIONS"].includes(method.toUpperCase())
  );
}
