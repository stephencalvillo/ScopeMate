/** Treat a session this close to running out as already expired. */
const EXPIRY_MARGIN_SECONDS = 5;

function readExpiry(token: string): number | null {
  try {
    const payload = token.split(".")[1];
    const json = atob(payload.replace(/-/g, "+").replace(/_/g, "/"));
    const { exp } = JSON.parse(json) as { exp?: unknown };
    return typeof exp === "number" ? exp : null;
  } catch {
    return null;
  }
}

/**
 * Whether the sign-in cookie a page request would send is missing or about to
 * run out. Clerk's cookies last about a minute and are renewed while the page
 * is active, so they are often out of date right after a phone wakes up.
 */
export function isSessionCookieStale(cookieHeader: string, nowMs: number) {
  const expiries = cookieHeader
    .split(";")
    .map((entry) => entry.trim())
    .filter((entry) => /^__session(_[^=]+)?=/.test(entry))
    .map((entry) => readExpiry(entry.slice(entry.indexOf("=") + 1)))
    .filter((expiry): expiry is number => expiry !== null);

  if (expiries.length === 0) return true;
  return Math.max(...expiries) - EXPIRY_MARGIN_SECONDS <= nowMs / 1000;
}
