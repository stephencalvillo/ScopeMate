import assert from "node:assert/strict";
import test from "node:test";
import { parseOwnerProjectTab } from "./owner-project-tabs";

test("reads the current tab names", () => {
  assert.equal(parseOwnerProjectTab("estimates"), "estimates");
  assert.equal(parseOwnerProjectTab("activity"), "activity");
  assert.equal(parseOwnerProjectTab("details"), "details");
});

test("old email links open the matching new tab", () => {
  assert.equal(parseOwnerProjectTab("reviewed-scopes"), "estimates");
  assert.equal(parseOwnerProjectTab("quotes"), "estimates");
  assert.equal(parseOwnerProjectTab("needs-attention"), "activity");
});

test("anything else opens Details", () => {
  assert.equal(parseOwnerProjectTab(null), "details");
  assert.equal(parseOwnerProjectTab("overview"), "details");
});
