"use client";

import { useState } from "react";
import { useAuth } from "@clerk/nextjs";
import { SegmentedToggle } from "@/components/estimate/category-pricing-controls";
import { EstimateChangeTotals } from "@/components/estimate/estimate-change-summary";
import { EstimateRangeInputs } from "@/components/estimate/estimate-range-inputs";
import { PaymentPlanEditor } from "@/components/estimate/payment-plan-editor";
import {
  PageSection,
  SectionSurface,
} from "@/components/layout/page-section";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useSignedInFetch } from "@/lib/auth/use-signed-in-fetch";
import {
  MAX_CHANGE_NOTE_LENGTH,
  buildEditableChangeLines,
  describeChange,
  serializeChangeLines,
  type EditableChangeLine,
  type EstimateChange,
} from "@/lib/estimates/estimate-change";
import { proposalRangeFromLineItems } from "@/lib/estimates/money";
import {
  paymentPlanProblem,
  type PaymentPlan,
} from "@/lib/estimates/payment-plan";
import { fetchStartingPaymentPlan } from "@/lib/estimates/starting-payment-plan-client";
import { reviewAuthenticatedFetch } from "@/lib/review/authenticated-review-fetch-client";
import { formatCategoryLabel } from "@/lib/utils";
import type { ContractorEstimate, ScopeItem } from "@/types";

/** Edits prices and the payment plan of an accepted estimate as a proposal. */
export function EstimateChangeEditor({
  token,
  scopeItems,
  estimate,
  pending,
  onSaved,
  onCancel,
}: {
  token: string;
  scopeItems: ScopeItem[];
  estimate: ContractorEstimate;
  /** The change already waiting for an answer, when editing it. */
  pending: EstimateChange | null;
  onSaved: () => void;
  onCancel: () => void;
}) {
  const { getToken } = useAuth();
  const signedInFetch = useSignedInFetch();
  const accepted = estimate.line_items ?? [];
  const [lines, setLines] = useState<EditableChangeLine[]>(() =>
    buildEditableChangeLines(scopeItems, pending?.line_items ?? accepted)
  );
  const [inputMode, setInputMode] = useState<"flat" | "range">(() =>
    lines.some((line) => Number(line.low) !== Number(line.high))
      ? "range"
      : "flat"
  );
  const [plan, setPlan] = useState<PaymentPlan>(
    (pending ? pending.payment_plan : estimate.payment_plan) ?? []
  );
  const [reason, setReason] = useState(pending?.reason ?? "");
  const [loadingPlan, setLoadingPlan] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const change = {
    line_items: serializeChangeLines(lines),
    previous_line_items: accepted,
    payment_plan: plan,
    previous_payment_plan: estimate.payment_plan ?? null,
  };
  const total = proposalRangeFromLineItems(change.line_items);
  const changed = describeChange(change).label !== null;
  const canSend =
    changed &&
    change.line_items.length > 0 &&
    reason.trim().length > 0 &&
    paymentPlanProblem(plan, total) === null;

  function updateLine(key: string, patch: Partial<EditableChangeLine>) {
    setLines((current) =>
      current.map((line) => (line.key === key ? { ...line, ...patch } : line))
    );
  }

  function changeInputMode(mode: "flat" | "range") {
    setInputMode(mode);
    // One price can't hold a range, so it becomes the top of it.
    if (mode === "flat") {
      setLines((current) =>
        current.map((line) => {
          const high = String(
            Math.max(Number(line.low) || 0, Number(line.high) || 0)
          );
          return { ...line, low: high, high };
        })
      );
    }
  }

  async function send() {
    setSaving(true);
    setError(null);
    try {
      const response = await reviewAuthenticatedFetch(
        getToken,
        token,
        "/estimate/change",
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            reason: reason.trim(),
            line_items: change.line_items,
            payment_plan: plan,
          }),
        }
      );
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.error ?? "Could not send this change.");
      }
      onSaved();
    } catch (sendError) {
      setError(
        sendError instanceof Error
          ? sendError.message
          : "Could not send this change."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <PageSection title={pending ? "Edit your change" : "Propose a change"}>
      <SectionSurface className="space-y-8">
        <p className="text-sm text-neutral-900">
          The accepted estimate stays as it is until the homeowner approves.
        </p>

        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-sm font-semibold text-neutral-900">Prices</h3>
            <SegmentedToggle
              value={inputMode}
              disabled={saving}
              options={[
                { value: "flat", label: "Flat" },
                { value: "range", label: "Range" },
              ]}
              onChange={changeInputMode}
            />
          </div>
          <ul className="divide-y divide-[var(--blueprint-line)] border-y border-[var(--blueprint-line)]">
            {lines.map((line) => {
              const categoryLabel = line.category
                ? formatCategoryLabel(line.category)
                : "No longer on the scope list";
              return (
                <li
                  key={line.key}
                  role="group"
                  aria-label={line.label}
                  className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-6"
                >
                  <div className="min-w-0 text-sm text-neutral-900">
                    <p className="[overflow-wrap:anywhere]">{line.label}</p>
                    {categoryLabel !== line.label || line.unpriced ? (
                      <p className="text-xs">
                        {[
                          categoryLabel !== line.label ? categoryLabel : null,
                          line.unpriced ? "No price yet" : null,
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    ) : null}
                  </div>
                  <EstimateRangeInputs
                    minValue={line.low}
                    maxValue={line.high}
                    inputMode={inputMode}
                    disabled={saving}
                    className="w-full shrink-0 self-auto max-sm:justify-start sm:w-[15rem]"
                    onMinChange={(low) => updateLine(line.key, { low })}
                    onMaxChange={(high) => updateLine(line.key, { high })}
                  />
                </li>
              );
            })}
          </ul>
        </div>

        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-neutral-900">
            Payment plan
          </h3>
          {plan.length > 0 ? (
            <>
              <p className="text-sm text-neutral-900">
                ScopeBuddy doesn&apos;t track payments. If the homeowner already
                paid some of these, set those to the dollar amount they paid.
              </p>
              <PaymentPlanEditor
                plan={plan}
                onChange={setPlan}
                total={total}
                disabled={saving}
              />
              <button
                type="button"
                className="text-sm font-medium text-red-600 underline underline-offset-4 disabled:opacity-50"
                disabled={saving}
                onClick={() => setPlan([])}
              >
                Remove payment plan
              </button>
            </>
          ) : (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={saving || loadingPlan}
              onClick={async () => {
                setLoadingPlan(true);
                setPlan(await fetchStartingPaymentPlan(signedInFetch));
                setLoadingPlan(false);
              }}
            >
              Add a payment plan
            </Button>
          )}
        </div>

        <div className="space-y-2">
          <label
            htmlFor="estimate-change-reason"
            className="block text-sm font-semibold text-neutral-900"
          >
            Why is this changing?
          </label>
          <Textarea
            id="estimate-change-reason"
            className="min-h-24"
            value={reason}
            maxLength={MAX_CHANGE_NOTE_LENGTH}
            disabled={saving}
            placeholder="For example: we found water damage behind the wall"
            onChange={(event) => setReason(event.target.value)}
          />
        </div>

        <EstimateChangeTotals change={change} />

        <div className="space-y-3">
          {error ? <p className="text-sm text-red-600">{error}</p> : null}
          <div className="flex flex-wrap items-center gap-3">
            <Button type="button" disabled={saving || !canSend} onClick={send}>
              {saving
                ? "Sending..."
                : pending
                  ? "Update change"
                  : "Send to homeowner"}
            </Button>
            <Button
              type="button"
              variant="secondary"
              disabled={saving}
              onClick={onCancel}
            >
              Cancel
            </Button>
          </div>
          {!changed || !reason.trim() ? (
            <p className="text-sm text-neutral-900">
              {!changed
                ? "Change a price or the payment plan to send this."
                : "Add a reason to send this."}
            </p>
          ) : null}
        </div>
      </SectionSurface>
    </PageSection>
  );
}
