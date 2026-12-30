"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check } from "lucide-react";
import { PaymentPlanEditor } from "@/components/estimate/payment-plan-editor";
import { Button } from "@/components/ui/button";
import { useSignedInFetch } from "@/lib/auth/use-signed-in-fetch";
import {
  STARTER_PAYMENT_PLAN,
  usualPaymentPlanProblem,
  type PaymentPlan,
} from "@/lib/estimates/payment-plan";

/** The payment plan a contractor's new estimates start with. */
export function ContractorUsualPaymentPlanForm({
  defaultPlan,
}: {
  defaultPlan: PaymentPlan;
}) {
  const router = useRouter();
  const signedInFetch = useSignedInFetch();
  const [plan, setPlan] = useState(defaultPlan);
  const [savedPlan, setSavedPlan] = useState(defaultPlan);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const changed = JSON.stringify(plan) !== JSON.stringify(savedPlan);

  function change(next: PaymentPlan) {
    setPlan(next);
    setSaved(false);
    setError(null);
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const response = await signedInFetch("/api/contractor/payment-plan", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.error ?? "Could not save your payment plan.");
      }
      setSavedPlan(plan);
      setSaved(true);
      router.refresh();
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Could not save your payment plan."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-1">
        <h2 className="font-display text-lg text-neutral-900">
          Usual payment plan
        </h2>
        <p className="text-sm text-neutral-900">
          New estimates start with this plan. You can change it on each one. Only
          the first payment can be a dollar amount, so the plan fits any size of
          job.
        </p>
      </div>
      {plan.length === 0 ? (
        <Button
          type="button"
          variant="secondary"
          disabled={saving}
          onClick={() => change(STARTER_PAYMENT_PLAN)}
        >
          Set up a payment plan
        </Button>
      ) : (
        <PaymentPlanEditor
          plan={plan}
          onChange={change}
          usual
          disabled={saving}
        />
      )}
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      {saved ? (
        <p className="flex items-center gap-1.5 text-sm font-semibold text-emerald-700">
          <Check className="h-4 w-4" aria-hidden />
          Payment plan saved.
        </p>
      ) : null}
      {plan.length > 0 || changed ? (
        <div className="flex flex-col-reverse items-center gap-4 pt-2 sm:flex-row sm:justify-between">
          {plan.length > 0 ? (
            <button
              type="button"
              className="text-sm font-medium text-red-600 underline underline-offset-4 disabled:opacity-50"
              disabled={saving}
              onClick={() => change([])}
            >
              Remove payment plan
            </button>
          ) : null}
          <Button
            type="submit"
            className="w-full sm:ml-auto sm:w-auto"
            disabled={saving || !changed || usualPaymentPlanProblem(plan) !== null}
          >
            {saving ? "Saving..." : "Save payment plan"}
          </Button>
        </div>
      ) : null}
    </form>
  );
}
