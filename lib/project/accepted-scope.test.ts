import assert from "node:assert/strict";
import test from "node:test";
import { buildAcceptedScopePricing } from "./accepted-scope";
import type { EstimateLineItem, ScopeItem } from "@/types";

const acceptedAt = "2026-12-30T02:22:49.000Z";
const before = "2026-12-06T19:53:04.000Z";
const after = "2026-12-31T10:00:00.000Z";

function item(overrides: Partial<ScopeItem>): ScopeItem {
  return {
    id: "item-1",
    project_id: "p",
    category: "demolition",
    text: "Remove the old finish",
    source: "ai",
    priority: "recommended",
    status: "active",
    sort_order: 0,
    needs_verification: false,
    created_at: before,
    updated_at: before,
    ...overrides,
  };
}

function line(overrides: Partial<EstimateLineItem>): EstimateLineItem {
  return {
    id: "line-1",
    estimate_id: "e",
    scope_item_id: null,
    description: "section:demolition",
    labor_cost: 300,
    material_cost: 300,
    total: 300,
    sort_order: 0,
    created_at: before,
    updated_at: before,
    ...overrides,
  };
}

test("section prices go on their section, and sections without one stay blank", () => {
  const pricing = buildAcceptedScopePricing({
    items: [item({}), item({ id: "item-2", category: "planning" })],
    lineItems: [line({})],
    acceptedAt,
  });
  assert.equal(pricing.sectionPrices.get("demolition"), "$300");
  assert.equal(pricing.sectionPrices.has("planning"), false);
  assert.equal(pricing.unlisted.length, 0);
});

test("item prices go on their item, including accepted suggestions", () => {
  const pricing = buildAcceptedScopePricing({
    items: [
      item({}),
      item({ id: "item-2", source: "contractor", suggestion_id: "s1" }),
    ],
    lineItems: [
      line({ scope_item_id: "item-1", description: "Remove", labor_cost: 100 }),
      line({ id: "l2", description: "suggestion:s1:Masking" }),
      line({ id: "l3", description: "suggestion:s2:Haul away" }),
    ],
    acceptedAt,
    openSuggestionIds: ["s2"],
  });
  assert.equal(pricing.itemPrices.get("item-1"), "$100 – $300");
  assert.equal(pricing.itemPrices.get("item-2"), "$300");
  assert.equal(pricing.suggestionPrices.get("s2"), "$300");
  assert.equal(pricing.unlisted.length, 0);
});

test("priced work missing from the scope list is still shown", () => {
  const pricing = buildAcceptedScopePricing({
    items: [item({})],
    lineItems: [
      line({ description: "section:drywall" }),
      line({ id: "l2", scope_item_id: "gone", description: "Old item" }),
      line({ id: "l3", description: "suggestion:declined:Haul away" }),
    ],
    acceptedAt,
  });
  assert.deepEqual(
    pricing.unlisted.map((entry) => entry.label),
    ["Drywall", "Old item", "Haul away"],
  );
});

test("only the homeowner's later changes are marked", () => {
  const { changes } = buildAcceptedScopePricing({
    items: [
      item({ id: "untouched" }),
      item({
        id: "added",
        source: "homeowner",
        created_at: after,
        updated_at: after,
      }),
      item({ id: "edited", source: "homeowner", updated_at: after }),
      item({
        id: "suggested",
        source: "contractor",
        created_at: after,
        updated_at: after,
      }),
      item({ id: "early", source: "homeowner" }),
    ],
    lineItems: [],
    acceptedAt,
  });
  assert.deepEqual(
    [...changes],
    [
      ["added", "added"],
      ["edited", "changed"],
    ],
  );
});

test("an approved price change covers the items it priced", () => {
  const items = [
    item({}),
    item({ id: "new", source: "homeowner", created_at: after, updated_at: after }),
    item({ id: "skipped", source: "homeowner", created_at: after, updated_at: after }),
  ];
  const pricing = buildAcceptedScopePricing({
    items,
    lineItems: [
      line({ scope_item_id: "item-1", description: "a" }),
      line({ id: "l2", scope_item_id: "new", description: "b" }),
    ],
    acceptedAt,
    pricedAt: "2027-01-02T00:00:00.000Z",
  });
  assert.deepEqual([...pricing.changes], [["skipped", "added"]]);
});
