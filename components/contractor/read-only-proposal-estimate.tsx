"use client";

import { useMemo } from "react";
import { SubmittedScopeEstimateRange } from "@/components/estimate/submitted-scope-estimate-range";
import { ScopeCategoryGroup } from "@/components/scope/scope-category-group";
import { ScopeItemWithEstimateRange } from "@/components/scope/scope-item-with-estimate-range";
import { PageSection, dividedSectionClassName } from "@/components/layout/page-section";
import { buildSubmittedEstimateDisplay } from "@/lib/estimates/submitted-estimate-display";
import { groupScopeItemsByCategory } from "@/lib/scope/group-by-category";
import type { ContractorEstimate, ScopeItem } from "@/types";

export function ReadOnlyProposalEstimate({
  scopeItems,
  estimate,
  embedded = false,
}: {
  scopeItems: ScopeItem[];
  estimate: ContractorEstimate;
  embedded?: boolean;
}) {
  const lineItems = estimate.line_items ?? [];
  const estimateDisplay = useMemo(
    () =>
      lineItems.length > 0
        ? buildSubmittedEstimateDisplay({ scopeItems, lineItems })
        : null,
    [lineItems, scopeItems]
  );
  const groups = useMemo(
    () => groupScopeItemsByCategory(scopeItems),
    [scopeItems]
  );

  const usesItemPricing = estimateDisplay?.pricingMode === "item";
  const usesSectionPricing = estimateDisplay?.pricingMode === "section";

  if (groups.length === 0) {
    return (
      <p className="text-sm text-neutral-900">
        This project does not have any scope items yet.
      </p>
    );
  }

  const list = (
    <div className="space-y-3">
      {groups.map((group) => {
        const sectionRange = estimateDisplay?.sectionRanges.get(group.category);

        return (
          <ScopeCategoryGroup
            key={group.category}
            dividerOnly
            category={group.category}
            itemCount={group.items.length}
            chevronAfterAside={usesSectionPricing && Boolean(sectionRange)}
            headerAside={
              usesSectionPricing && sectionRange ? (
                <SubmittedScopeEstimateRange
                  className="h-auto md:h-11"
                  laborCost={sectionRange.labor_cost}
                  materialCost={sectionRange.material_cost}
                />
              ) : null
            }
          >
            {group.items.map((item) => {
              const itemRange = estimateDisplay?.scopeItemRanges.get(item.id);

              return (
                <ScopeItemWithEstimateRange
                  key={item.id}
                  item={item}
                  range={usesItemPricing ? itemRange : null}
                />
              );
            })}
          </ScopeCategoryGroup>
        );
      })}
    </div>
  );

  if (embedded) {
    return list;
  }

  return (
    <PageSection title="Scope of work" className={dividedSectionClassName}>
      {list}
    </PageSection>
  );
}
