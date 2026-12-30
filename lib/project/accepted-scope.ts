import {
  displaySectionEstimateLabel,
  parseDraftAddEstimateDescription,
  parseSectionEstimateCategory,
} from "@/lib/estimates/inline-estimate";
import {
  proposalRangeFromLineItems,
  formatProposalRange,
} from "@/lib/estimates/money";
import type { EstimateLineItem, ScopeItem } from "@/types";

export type ScopeChangeSinceAccepted = "added" | "changed";

export type AcceptedScopePricing = {
  /** Price label per category, when the contractor priced whole sections. */
  sectionPrices: Map<string, string>;
  /** Price label per scope item id, when the contractor priced item by item. */
  itemPrices: Map<string, string>;
  /** Price label per suggestion that is still waiting for an answer. */
  suggestionPrices: Map<string, string>;
  /** Homeowner changes the accepted price can't have covered. */
  changes: Map<string, ScopeChangeSinceAccepted>;
  /** Priced work that is no longer on the scope list. */
  unlisted: { id: string; label: string; price: string }[];
};

function priceLabel(line: EstimateLineItem) {
  const { minTotal, maxTotal } = proposalRangeFromLineItems([line]);
  return formatProposalRange(minTotal, maxTotal);
}

function changeSinceAccepted(
  item: ScopeItem,
  acceptedAt: string | null | undefined,
  pricedAt: string | null | undefined,
  missingPrice: boolean,
): ScopeChangeSinceAccepted | null {
  // The contractor's own suggestions were part of what they priced.
  if (!acceptedAt || item.source === "contractor") return null;
  const accepted = new Date(acceptedAt).getTime();
  const priced = new Date(pricedAt ?? acceptedAt).getTime();
  const created = new Date(item.created_at).getTime();
  if (created > priced || (created > accepted && missingPrice)) return "added";
  if (
    item.source === "homeowner" &&
    new Date(item.updated_at).getTime() > priced
  ) {
    return "changed";
  }
  return null;
}

/**
 * Lines an accepted estimate up with the project's current scope list. Every
 * price ends up somewhere, so what's shown always adds up to the total.
 */
export function buildAcceptedScopePricing({
  items,
  lineItems,
  acceptedAt,
  pricedAt,
  openSuggestionIds = [],
}: {
  /** The items shown on the scope list. */
  items: ScopeItem[];
  lineItems: EstimateLineItem[];
  acceptedAt?: string | null;
  /** When an approved price change last updated these prices. */
  pricedAt?: string | null;
  openSuggestionIds?: string[];
}): AcceptedScopePricing {
  const categories = new Set(items.map((item) => item.category));
  const itemIds = new Set(items.map((item) => item.id));
  const itemIdBySuggestion = new Map(
    items
      .filter((item) => item.suggestion_id)
      .map((item) => [item.suggestion_id as string, item.id]),
  );
  const openSuggestions = new Set(openSuggestionIds);

  const pricing: AcceptedScopePricing = {
    sectionPrices: new Map(),
    itemPrices: new Map(),
    suggestionPrices: new Map(),
    changes: new Map(),
    unlisted: [],
  };

  for (const line of lineItems) {
    const price = priceLabel(line);
    if (!price) continue;

    const category = parseSectionEstimateCategory(line.description);
    const suggestion = parseDraftAddEstimateDescription(line.description);
    const itemId =
      line.scope_item_id ??
      (suggestion ? itemIdBySuggestion.get(suggestion.suggestionId) : null);

    if (category && categories.has(category)) {
      pricing.sectionPrices.set(category, price);
    } else if (
      itemId &&
      itemIds.has(itemId) &&
      !pricing.itemPrices.has(itemId)
    ) {
      pricing.itemPrices.set(itemId, price);
    } else if (suggestion && openSuggestions.has(suggestion.suggestionId)) {
      pricing.suggestionPrices.set(suggestion.suggestionId, price);
    } else {
      pricing.unlisted.push({
        id: line.id,
        label: category
          ? displaySectionEstimateLabel(category)
          : (suggestion?.suggestedText ?? line.description),
        price,
      });
    }
  }

  for (const item of items) {
    const change = changeSinceAccepted(
      item,
      acceptedAt,
      pricedAt,
      // Priced item by item, so an item without a price isn't covered.
      pricing.sectionPrices.size === 0 && !pricing.itemPrices.has(item.id),
    );
    if (change) pricing.changes.set(item.id, change);
  }

  return pricing;
}
