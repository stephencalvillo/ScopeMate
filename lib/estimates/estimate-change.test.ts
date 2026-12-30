import assert from "node:assert/strict";
import test from "node:test";
import {
  buildEditableChangeLines,
  changedPrices,
  describeChange,
  pricesLastAgreedAt,
  serializeChangeLines,
  totalDifferenceLabel,
  type EstimateChange,
} from "./estimate-change";
import type { ScopeItem } from "@/types";

function item(id: string, category: string, text: string, extra = {}) {
  return { id, category, text, ...extra } as ScopeItem;
}

function line(
  description: string,
  low: number,
  high = low,
  scope_item_id: string | null = null
) {
  return { scope_item_id, description, labor_cost: low, material_cost: high };
}

test("opening and saving without edits changes nothing", () => {
  const items = [item("a", "demolition", "Remove tile"), item("b", "paint", "Paint")];
  for (const accepted of [
    [line("section:demolition", 500), line("section:paint", 100, 300)],
    [line("Remove tile", 500, 500, "a"), line("Paint", 100, 300, "b")],
    // Priced work no longer on the scope list keeps its price.
    [line("Remove tile", 500, 500, "a"), line("Old work", 80)],
  ]) {
    const saved = serializeChangeLines(buildEditableChangeLines(items, accepted));
    assert.deepEqual(changedPrices(accepted, saved), []);
    assert.equal(totalDifferenceLabel(accepted, saved), null);
  }
});

test("accepted suggestions keep their price and new items can be priced", () => {
  const accepted = [
    line("Remove tile", 500, 500, "a"),
    line("suggestion:s1:Mask the floor", 90),
  ];
  const lines = buildEditableChangeLines(
    [
      item("a", "demolition", "Remove tile"),
      item("m", "demolition", "Mask the floor", { suggestion_id: "s1" }),
      item("n", "demolition", "Haul away"),
    ],
    accepted
  );
  assert.deepEqual(
    lines.map((entry) => [entry.label, entry.high, entry.unpriced]),
    [
      ["Remove tile", "500", false],
      ["Mask the floor", "90", false],
      ["Haul away", "0", true],
    ]
  );
  lines[2] = { ...lines[2], low: "200", high: "200" };
  const saved = serializeChangeLines(lines);
  assert.deepEqual(
    changedPrices(accepted, saved).map((price) => [
      price.label,
      price.before,
      price.after,
    ]),
    [["Haul away", null, "$200"]]
  );
  assert.equal(totalDifferenceLabel(accepted, saved), "+$200");
});

test("a plan added to an estimate without one is a payment plan change", () => {
  const lines = [line("section:demolition", 500)];
  const base = {
    line_items: lines,
    previous_line_items: lines,
    previous_payment_plan: null,
  };
  assert.equal(describeChange({ ...base, payment_plan: [] }).label, null);
  assert.equal(
    describeChange({
      ...base,
      payment_plan: [{ label: "On completion", unit: "balance", value: 0 }],
    }).label,
    "a new payment plan"
  );
});

test("only approved price changes move the agreed date", () => {
  const change = (status: EstimateChange["status"], after: number, at: string) =>
    ({
      status,
      updated_at: at,
      line_items: [line("section:demolition", after)],
      previous_line_items: [line("section:demolition", 500)],
      payment_plan: null,
      previous_payment_plan: null,
    }) as EstimateChange;
  assert.equal(
    pricesLastAgreedAt([
      change("declined", 900, "2026-12-05T00:00:00Z"),
      change("approved", 500, "2026-12-04T00:00:00Z"),
      change("approved", 700, "2026-12-03T00:00:00Z"),
    ]),
    "2026-12-03T00:00:00Z"
  );
});
