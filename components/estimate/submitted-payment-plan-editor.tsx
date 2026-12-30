"use client";

import { useState } from "react";
import { useAuth } from "@clerk/nextjs";
import { Check } from "lucide-react";
import { PaymentPlanEditor } from "@/components/estimate/payment-plan-editor";
import { PaymentPlanSummary } from "@/components/estimate/payment-plan-summary";
import { Button } from "@/components/ui/button";
import { useSignedInFetch } from "@/lib/auth/use-signed-in-fetch";
import { proposalRangeFromLineItems } from "@/lib/estimates/money";
import {
  STARTER_PAYMENT_PLAN,
  paymentPlanProblem,
  type PaymentPlan,
} from "@/lib/estimates/payment-plan";
import { reviewAuthenticatedFetch } from "@/lib/review/authenticated-review-fetch-client";
import type { ContractorEstimate } from "@/types";

/** Lets a contractor add or change the plan while the homeowner decides. */
export function SubmittedPaymentPlanEditor({
  token,
  estimate,
  onSaved,
}: {
  token: string;
  estimate: ContractorEstimate;
  onSaved: () => void;
}) {
  const { getToken } = useAuth();
  const signedInFetch = useSignedInFetch();
  const [savedPlan, setSavedPlan] = useState<PaymentPlan>(
    estimate.payment_plan ?? []
  );
  const [draft, setDraft] = useState<PaymentPlan | null>(null);
  const [starting, setStarting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const total = proposalRangeFromLineItems(estimate.line_items ?? []);

  async function startEditing() {
    setMessage(null);
    setError(null);
    if (savedPlan.length > 0) {
      setDraft(savedPlan);
      return;
    }

    setStarting(true);
    let usual: PaymentPlan | null = null;
    try {
      const response = await signedInFetch("/api/contractor/payment-plan");
      if (response.ok) usual = (await response.json()).plan ?? null;
    } catch {
      // No usual plan to start from, so use the starter one.
    }
    setDraft(usual?.length ? usual : STARTER_PAYMENT_PLAN);
    setStarting(false);
  }

  async function save(plan: PaymentPlan) {
    setSaving(true);
    setError(null);
    try {
      const response = await reviewAuthenticatedFetch(
        getToken,
        token,
        "/estimate/payment-plan",
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ plan }),
        }
      );
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.error ?? "Could not save the payment plan.");
      }
      setSavedPlan(plan);
      setDraft(null);
      setMessage(
        plan.length > 0
          ? "Payment plan saved. The homeowner can see it now."
          : "Payment plan removed."
      );
      onSaved();
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Could not save the payment plan."
      );
    } finally {
      setSaving(false);
    }
  }

  if (draft) {
    return (
      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-neutral-900">Payment plan</h3>
        <PaymentPlanEditor
          plan={draft}
          onChange={setDraft}
          total={total}
          disabled={saving}
        />
        {error ? <p className="text-sm text-red-600">{error}</p> : null}
        <div className="flex flex-wrap items-center gap-3">
          <Button
            type="button"
            disabled={saving || paymentPlanProblem(draft, total) !== null}
            onClick={() => save(draft)}
          >
            {saving ? "Saving..." : "Save payment plan"}
          </Button>
          <Button
            type="button"
            variant="secondary"
            disabled={saving}
            onClick={() => {
              setDraft(null);
              setError(null);
            }}
          >
            Cancel
          </Button>
          {savedPlan.length > 0 ? (
            <button
              type="button"
              className="ml-auto text-sm font-medium text-red-600 underline underline-offset-4 disabled:opacity-50"
              disabled={saving}
              onClick={() => save([])}
            >
              Remove payment plan
            </button>
          ) : null}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <PaymentPlanSummary estimate={{ ...estimate, payment_plan: savedPlan }} />
      {message ? (
        <p className="flex items-center gap-1.5 text-sm font-semibold text-emerald-700">
          <Check className="h-4 w-4 shrink-0" aria-hidden />
          {message}
        </p>
      ) : null}
      <Button
        type="button"
        variant="secondary"
        size="sm"
        disabled={starting}
        onClick={startEditing}
      >
        {savedPlan.length > 0 ? "Edit payment plan" : "Add a payment plan"}
      </Button>
    </div>
  );
}
