"use client";

import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { useContractorEstimate } from "@/components/estimate/contractor-estimate-context";
import { PaymentPlanEditor } from "@/components/estimate/payment-plan-editor";
import { PageSection, dividedSectionClassName } from "@/components/layout/page-section";
import { Button } from "@/components/ui/button";
import { useSignedInFetch } from "@/lib/auth/use-signed-in-fetch";
import {
  STARTER_PAYMENT_PLAN,
  toUsualPaymentPlan,
  usualPaymentPlanProblem,
} from "@/lib/estimates/payment-plan";

/** The payment plan on an estimate a contractor is still writing. */
export function ContractorPaymentPlanSection() {
  const {
    canEdit,
    showEstimate,
    hasPricing,
    saving,
    submitting,
    computedMinTotal,
    computedMaxTotal,
    paymentPlan,
    setPaymentPlan,
    usualPaymentPlan,
    canSaveUsualPlan,
    markUsualPaymentPlan,
  } = useContractorEstimate();
  const signedInFetch = useSignedInFetch();
  const [savingUsual, setSavingUsual] = useState(false);
  const [savedUsual, setSavedUsual] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setSavedUsual(false);
    setError(null);
  }, [paymentPlan]);

  if (!canEdit || !showEstimate || !hasPricing) return null;

  const plan = paymentPlan ?? [];
  const busy = saving || submitting;
  const total = { minTotal: computedMinTotal, maxTotal: computedMaxTotal };
  const asUsual = toUsualPaymentPlan(plan, total);
  const converted = plan.some((step, index) => step.unit !== asUsual[index].unit);
  const isUsual =
    usualPaymentPlan !== null &&
    JSON.stringify(asUsual) === JSON.stringify(usualPaymentPlan);

  async function saveUsual() {
    setSavingUsual(true);
    setError(null);
    try {
      const response = await signedInFetch("/api/contractor/payment-plan", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan: asUsual }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.error ?? "Could not save your usual plan.");
      }
      markUsualPaymentPlan(asUsual);
      setSavedUsual(true);
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Could not save your usual plan."
      );
    } finally {
      setSavingUsual(false);
    }
  }

  return (
    <PageSection
      title="Payment plan"
      description="Optional. Show the homeowner when each payment is due."
      className={dividedSectionClassName}
    >
      {plan.length === 0 ? (
        <Button
          type="button"
          variant="secondary"
          disabled={busy}
          onClick={() =>
            setPaymentPlan(
              usualPaymentPlan?.length ? usualPaymentPlan : STARTER_PAYMENT_PLAN
            )
          }
        >
          Add a payment plan
        </Button>
      ) : (
        <div className="space-y-4">
          <PaymentPlanEditor
            plan={plan}
            onChange={setPaymentPlan}
            total={total}
            disabled={busy}
          />
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            {savedUsual ? (
              <p className="flex items-center gap-1.5 text-sm font-semibold text-emerald-700">
                <Check className="h-4 w-4" aria-hidden />
                {converted
                  ? "Saved. Payments after the deposit were saved as percentages."
                  : "Saved. New estimates will start with this plan."}
              </p>
            ) : canSaveUsualPlan && !isUsual ? (
              <button
                type="button"
                className="text-sm font-medium text-neutral-900 underline underline-offset-4 disabled:opacity-50"
                disabled={savingUsual || busy || usualPaymentPlanProblem(asUsual) !== null}
                onClick={saveUsual}
              >
                {savingUsual ? "Saving..." : "Save as my usual plan"}
              </button>
            ) : null}
            <button
              type="button"
              className="text-sm font-medium text-red-600 underline underline-offset-4 disabled:opacity-50"
              disabled={busy}
              onClick={() => setPaymentPlan([])}
            >
              Remove payment plan
            </button>
          </div>
          {error ? <p className="text-sm text-red-600">{error}</p> : null}
        </div>
      )}
    </PageSection>
  );
}
