import assert from "node:assert/strict";
import test from "node:test";
import { isSessionCookieStale } from "./session-cookie";
import { createVisitedPages, isSaveRequest } from "./visited-pages";

const now = 1_800_000_000_000;
const token = (exp: number) =>
  `h.${Buffer.from(JSON.stringify({ exp })).toString("base64url")}.s`;

test("session cookie: missing, expired and unreadable count as stale", () => {
  assert.equal(isSessionCookieStale("", now), true);
  assert.equal(isSessionCookieStale("__session=nonsense", now), true);
  assert.equal(isSessionCookieStale(`__session=${token(now / 1000 - 1)}`, now), true);
  assert.equal(isSessionCookieStale(`__session=${token(now / 1000 + 3)}`, now), true);
});

test("session cookie: a current one is fine, whichever name it has", () => {
  const good = token(now / 1000 + 50);
  const old = token(now / 1000 - 50);
  assert.equal(isSessionCookieStale(`a=1; __session=${good}`, now), false);
  assert.equal(
    isSessionCookieStale(`__session=${old}; __session_ab12=${good}`, now),
    false
  );
});

test("a kept page is only out of date if something was saved after it loaded", () => {
  const pages = createVisitedPages();
  assert.equal(pages.recordVisit("/projects", 1), false);
  assert.equal(pages.recordVisit("/projects/1", 2), false);
  assert.equal(pages.recordVisit("/projects", 3), false);
  pages.recordChange(4);
  // Never opened before, so there is no old copy.
  assert.equal(pages.recordVisit("/projects/2", 5), false);
  assert.equal(pages.recordVisit("/projects", 6), true);
  // That refresh dropped the other copies too.
  assert.equal(pages.recordVisit("/projects/1", 7), false);
  assert.equal(pages.recordVisit("/projects", 8), false);
});

test("only saves to our own API count as changes", () => {
  const origin = "https://scopebuddy.ai";
  const url = (path: string) => new URL(path, origin);
  assert.equal(isSaveRequest(url("/api/projects/1"), "patch", origin), true);
  assert.equal(isSaveRequest(url("/api/projects/1"), "GET", origin), false);
  assert.equal(isSaveRequest(url("/projects/1"), "POST", origin), false);
  assert.equal(isSaveRequest(new URL("https://x.dev/api/a"), "POST", origin), false);
});
