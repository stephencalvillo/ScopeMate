import { z } from "zod";
import {
  displaySectionEstimateLabel,
  inferGlobalPricingMode,
  parseDraftAddEstimateDescription,
  parseSectionEstimateCategory,
  sectionEstimateDescription,
} from "@/lib/estimates/inline-estimate";
import {
  estimateRangeBounds,
  formatCurrency,
  formatProposalRange,
  normalizeEstimateRangeStorage,
  proposalRangeFromLineItems,
} from "@/lib/estimates/money";
import { paymentPlanSchema, type PaymentPlan } from "@/lib/estimates/payment-plan";
import type { EstimateLineItem, ScopeItem } from "@/types";

export type EstimateChangeStatus =
  | "pending"
  | "approved"
  | "declined"
  | "withdrawn";

export type EstimateChangeLine = {
  scope_item_id: string | null;
  description: string;
  labor_cost: number;
  material_cost: number;
};

/** A new price or payment plan proposed on an accepted estimate. */
export type EstimateChange = {
  id: string;
  project_id: string;
  estimate_id: string;
  invitation_id: string;
  status: EstimateChangeStatus;
  reason: string;
  line_items: EstimateChangeLine[];
  previous_line_items: EstimateChangeLine[];
  payment_plan: PaymentPlan | null;
  previous_payment_plan: PaymentPlan | null;
  homeowner_note: string | null;
  created_at: string;
  /** Changes when the contractor edits it. */
  updated_at: string;
  decided_at: string | null;
};

export const MAX_CHANGE_NOTE_LENGTH = 500;

export const estimateChangeInputSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(1, "Say why this is changing.")
    .max(MAX_CHANGE_NOTE_LENGTH),
  line_items: z
    .array(
      z.object({
        scope_item_id: z.string().uuid().nullable(),
        description: z.string().trim().min(1).max(2000),
        labor_cost: z.number().min(0).max(99_999_999),
        material_cost: z.number().min(0).max(99_999_999),
      })
    )
    .min(1, "Keep at least one price.")
    .max(500),
  payment_plan: paymentPlanSchema,
});

export type EstimateChangeInput = z.infer<typeof estimateChangeInputSchema>;

/** One price the contractor can edit. */
export type EditableChangeLine = {
  key: string;
  category: string | null;
  label: string;
  scope_item_id: string | null;
  /** As stored on the estimate, which is how other pages find the line. */
  description: string;
  low: string;
  high: string;
  /** Nothing in the accepted estimate covers this yet. */
  unpriced: boolean;
};

type PricedLine = Pick<
  EstimateLineItem,
  "scope_item_id" | "description" | "labor_cost" | "material_cost"
>;

function lineLabel(line: PricedLine) {
  const category = parseSectionEstimateCategory(line.description);
  if (category) return displaySectionEstimateLabel(category);
  return (
    parseDraftAddEstimateDescription(line.description)?.suggestedText ??
    line.description
  );
}

function lineKey(line: PricedLine) {
  if (parseSectionEstimateCategory(line.description)) return line.description;
  const suggestion = parseDraftAddEstimateDescription(line.description);
  if (suggestion) return `suggestion:${suggestion.suggestionId}`;
  return line.scope_item_id
    ? `item:${line.scope_item_id}`
    : `other:${line.description}`;
}

/**
 * Everything that can be priced: the current scope list, then any priced work
 * that is no longer on it, so an accepted price is never dropped by accident.
 */
export function buildEditableChangeLines(
  scopeItems: ScopeItem[],
  lineItems: PricedLine[]
): EditableChangeLine[] {
  const mode = inferGlobalPricingMode(
    scopeItems,
    lineItems as EstimateLineItem[]
  );
  const left = [...lineItems];
  const take = (matches: (line: PricedLine) => boolean) => {
    const index = left.findIndex(matches);
    return index === -1 ? null : left.splice(index, 1)[0];
  };
  const toLine = (
    fallback: Pick<PricedLine, "scope_item_id" | "description">,
    label: string,
    category: string | null,
    priced: PricedLine | null
  ): EditableChangeLine => {
    const source = priced ?? fallback;
    // Older lines can hold the two ends in either order.
    const { low, high } = estimateRangeBounds(
      Number(priced?.labor_cost ?? 0),
      Number(priced?.material_cost ?? 0)
    );
    return {
      key: lineKey({ labor_cost: 0, material_cost: 0, ...source }),
      category,
      label,
      scope_item_id: source.scope_item_id,
      // A line tied to a scope item follows that item's current wording.
      description: source.scope_item_id
        ? fallback.description
        : source.description,
      low: String(low),
      high: String(high),
      unpriced: !priced,
    };
  };

  const lines: EditableChangeLine[] = [];
  const categories = [...new Set(scopeItems.map((item) => item.category))];

  for (const category of categories) {
    if (mode === "section") {
      lines.push(
        toLine(
          {
            scope_item_id: null,
            description: sectionEstimateDescription(category),
          },
          displaySectionEstimateLabel(category),
          category,
          take(
            (line) => parseSectionEstimateCategory(line.description) === category
          )
        )
      );
      continue;
    }

    for (const item of scopeItems) {
      if (item.category !== category) continue;
      lines.push(
        toLine(
          { scope_item_id: item.id, description: item.text },
          item.text,
          category,
          take(
            (line) =>
              line.scope_item_id === item.id ||
              (Boolean(item.suggestion_id) &&
                parseDraftAddEstimateDescription(line.description)
                  ?.suggestionId === item.suggestion_id)
          )
        )
      );
    }
  }

  return [
    ...lines,
    ...left.map((line, index) => ({
      ...toLine(line, lineLabel(line), null, line),
      key: `left:${index}`,
    })),
  ];
}

export function serializeChangeLines(
  lines: EditableChangeLine[]
): EstimateChangeLine[] {
  return lines
    .map((line) => ({
      scope_item_id: line.scope_item_id,
      description: line.description,
      ...normalizeEstimateRangeStorage(
        Math.max(0, Number(line.low) || 0),
        Math.max(0, Number(line.high) || 0)
      ),
    }))
    .filter((line) => line.material_cost > 0);
}

export type ChangedPrice = {
  key: string;
  label: string;
  before: string | null;
  after: string | null;
};

function priceOf(lines: PricedLine[]) {
  const { minTotal, maxTotal } = proposalRangeFromLineItems(lines);
  return formatProposalRange(minTotal, maxTotal) || null;
}

/** Only the lines whose price is different. */
export function changedPrices(
  before: PricedLine[],
  after: PricedLine[]
): ChangedPrice[] {
  const grouped = new Map<
    string,
    { label: string; before: PricedLine[]; after: PricedLine[] }
  >();
  const add = (side: "before" | "after", line: PricedLine) => {
    const key = lineKey(line);
    const entry = grouped.get(key) ?? {
      label: lineLabel(line),
      before: [],
      after: [],
    };
    entry[side].push(line);
    grouped.set(key, entry);
  };
  before.forEach((line) => add("before", line));
  after.forEach((line) => add("after", line));

  return [...grouped].flatMap(([key, entry]) => {
    const was = proposalRangeFromLineItems(entry.before);
    const is = proposalRangeFromLineItems(entry.after);
    if (was.minTotal === is.minTotal && was.maxTotal === is.maxTotal) return [];
    return [
      {
        key,
        label: entry.label,
        before: priceOf(entry.before),
        after: priceOf(entry.after),
      },
    ];
  });
}

function signed(amount: number) {
  if (Math.round(amount) === 0) return "no change";
  return `${amount > 0 ? "+" : "\u2212"}${formatCurrency(Math.abs(amount))}`;
}

/** How the total moves, such as "+$2,500". Null when it stays the same. */
export function totalDifferenceLabel(before: PricedLine[], after: PricedLine[]) {
  const was = proposalRangeFromLineItems(before);
  const is = proposalRangeFromLineItems(after);
  const low = is.minTotal - was.minTotal;
  const high = is.maxTotal - was.maxTotal;
  if (low === 0 && high === 0) return null;
  if (low === high) return signed(high);
  return `low end ${signed(low)}, high end ${signed(high)}`;
}

function samePlan(a: PaymentPlan | null, b: PaymentPlan | null) {
  const simplify = (plan: PaymentPlan | null) =>
    JSON.stringify(
      (plan ?? []).map((step) => [step.label, step.unit, step.value])
    );
  return simplify(a) === simplify(b);
}

/** What a change touches, for its title and to refuse one that does nothing. */
export function describeChange(
  change: Pick<
    EstimateChange,
    | "line_items"
    | "previous_line_items"
    | "payment_plan"
    | "previous_payment_plan"
  >
) {
  const prices =
    changedPrices(change.previous_line_items, change.line_items).length > 0;
  const plan = !samePlan(change.payment_plan, change.previous_payment_plan);
  return {
    prices,
    plan,
    label:
      prices && plan
        ? "a new price and payment plan"
        : prices
          ? "a new price"
          : plan
            ? "a new payment plan"
            : null,
  };
}

/** Since when the homeowner's scope edits aren't covered by the price. */
export function pricesLastAgreedAt(changes: EstimateChange[]): string | null {
  return changes.reduce<string | null>(
    (latest, change) =>
      change.status === "approved" &&
      describeChange(change).prices &&
      (!latest || new Date(change.updated_at) > new Date(latest))
        ? change.updated_at
        : latest,
    null
  );
}
