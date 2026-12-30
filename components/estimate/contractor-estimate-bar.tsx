"use client";

import { useContractorEstimate } from "@/components/estimate/contractor-estimate-context";
import { PageSection, dividedSectionClassName } from "@/components/layout/page-section";
import {
  ESTIMATE_DISCLAIMER,
  PROPOSAL_DISCLAIMER,
  formatCurrency,
} from "@/lib/estimates/money";

export function ContractorEstimateBar({
  embedded = false,
}: {
  embedded?: boolean;
}) {
  const {
    loading,
    generating,
    showEstimate,
    submitted,
    priceInputMode,
    computedMinTotal,
    computedMaxTotal,
    message,
    error,
  } = useContractorEstimate();

  if (loading || generating || !showEstimate) {
    return null;
  }

  const hasRange = computedMinTotal > 0 || computedMaxTotal > 0;
  const showSingleAmount =
    priceInputMode === "flat" || computedMinTotal === computedMaxTotal;

  const body = (
    <div className="space-y-2">
      {hasRange ? (
        showSingleAmount ? (
          <p className="font-display text-2xl tracking-tight text-neutral-900">
            {formatCurrency(computedMaxTotal)}
          </p>
        ) : (
          <div className="flex items-center gap-2 font-display text-2xl tracking-tight text-neutral-900">
            <span>{formatCurrency(computedMinTotal)}</span>
            <span className="h-px w-4 shrink-0 bg-neutral-300" aria-hidden />
            <span>{formatCurrency(computedMaxTotal)}</span>
          </div>
        )
      ) : (
        <p className="font-display text-2xl tracking-tight text-neutral-900">
          —
        </p>
      )}
      <p className="text-sm text-neutral-900">
        {submitted ? PROPOSAL_DISCLAIMER : ESTIMATE_DISCLAIMER}
      </p>
      {message ? <p className="text-sm text-neutral-900">{message}</p> : null}
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
    </div>
  );

  if (embedded) {
    return body;
  }

  return (
    <PageSection
      title={submitted ? "Estimate total" : "Draft estimate total"}
      className={dividedSectionClassName}
    >
      {body}
    </PageSection>
  );
}
