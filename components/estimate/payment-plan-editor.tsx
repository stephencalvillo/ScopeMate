"use client";

import { Plus, X } from "lucide-react";
import { SegmentedToggle } from "@/components/estimate/category-pricing-controls";
import { Button } from "@/components/ui/button";
import { InfoTip } from "@/components/ui/info-tip";
import { Input } from "@/components/ui/input";
import {
  DEPOSIT_LABEL,
  MAX_PAYMENT_STEPS,
  formatPaymentAmount,
  paymentPlanAmounts,
  paymentPlanProblem,
  paymentStepPercent,
  usualPaymentPlanProblem,
  type PaymentPlan,
  type PaymentPlanStep,
  type PaymentPlanTotal,
} from "@/lib/estimates/payment-plan";
import { cn } from "@/lib/utils";

/**
 * When each payment fits on one line. A usual plan shows no dollar column, so
 * it fits in a much narrower space than a plan for a specific estimate.
 */
const estimateRow = {
  list: "@min-[42rem]:space-y-3",
  item: "@min-[42rem]:flex-nowrap",
  name: "@min-[42rem]:basis-0",
  balance: "@min-[42rem]:w-[13rem] @min-[42rem]:flex-none",
  amount: "@min-[42rem]:order-none @min-[42rem]:w-[13rem]",
  amountInput: "w-[6.5rem]",
};
const usualRow: typeof estimateRow = {
  list: "@min-[26rem]:space-y-3",
  item: "@min-[26rem]:flex-nowrap",
  name: "@min-[26rem]:basis-0",
  // Also covers the space of the remove button, which this row doesn't have.
  balance: "@min-[26rem]:w-[13.5rem] @min-[26rem]:flex-none",
  amount: "@min-[26rem]:order-none @min-[26rem]:w-[10rem]",
  amountInput: "w-20",
};

/**
 * Edits a payment plan. The last payment is always whatever is left, so the
 * plan can't fail to add up. A `usual` plan isn't for one job, so it has no
 * total and only the first payment can be a dollar amount.
 */
export function PaymentPlanEditor({
  plan,
  onChange,
  total,
  usual = false,
  disabled = false,
}: {
  plan: PaymentPlan;
  onChange: (plan: PaymentPlan) => void;
  total?: PaymentPlanTotal | null;
  usual?: boolean;
  disabled?: boolean;
}) {
  const row = usual ? usualRow : estimateRow;
  const amounts = total ? paymentPlanAmounts(plan, total) : null;
  const problem = usual
    ? usualPaymentPlanProblem(plan)
    : paymentPlanProblem(plan, total);

  function updateStep(index: number, patch: Partial<PaymentPlanStep>) {
    onChange(
      plan.map((step, current) =>
        current === index ? { ...step, ...patch } : step
      )
    );
  }

  // Removing the deposit can be undone here. Other payments can't replace it,
  // because in a usual plan only the first one can be a dollar amount.
  const hasDeposit = plan.some((step) => /deposit/i.test(step.label));

  function addDeposit() {
    onChange([{ label: DEPOSIT_LABEL, unit: "percent", value: 10 }, ...plan]);
  }

  function addStep() {
    onChange([
      ...plan.slice(0, -1),
      { label: "", unit: "percent", value: 0 },
      plan[plan.length - 1],
    ]);
  }

  return (
    <div className="@container space-y-4">
      <ol className={cn("space-y-5", row.list)}>
        {plan.map((step, index) => {
          const isBalance = step.unit === "balance";
          const percent = isBalance ? paymentStepPercent(plan, index) : null;
          const name = step.label.trim() || `payment ${index + 1}`;

          return (
            <li
              key={index}
              className={cn(
                "flex flex-wrap items-center gap-x-3 gap-y-2",
                row.item
              )}
            >
              {index === 0 && step.label === DEPOSIT_LABEL ? (
                <div
                  className={cn(
                    "relative flex min-h-11 min-w-0 flex-1 basis-[calc(100%-3.5rem)] items-center gap-2 text-sm text-neutral-900",
                    row.name
                  )}
                >
                  {DEPOSIT_LABEL}
                  <InfoTip text="Some states limit how much you can ask for as a deposit. Check the rules where you work." />
                </div>
              ) : (
                <Input
                  value={step.label}
                  maxLength={80}
                  disabled={disabled}
                  aria-label={`Payment ${index + 1} name`}
                  placeholder="What it's due for"
                  className={cn(
                    "w-auto min-w-0 flex-1 basis-[calc(100%-3.5rem)]",
                    row.name
                  )}
                  onChange={(event) =>
                    updateStep(index, { label: event.target.value })
                  }
                />
              )}
              {isBalance ? (
                <p
                  className={cn(
                    "flex min-h-11 flex-1 items-center text-sm text-neutral-900",
                    row.balance
                  )}
                >
                  Remaining balance
                  {percent !== null && percent > 0 ? ` (${percent}%)` : ""}
                </p>
              ) : (
                <div
                  className={cn(
                    "order-1 flex shrink-0 items-center gap-2",
                    row.amount
                  )}
                >
                  <Input
                    type="number"
                    min="0"
                    step="any"
                    inputMode="decimal"
                    disabled={disabled}
                    aria-label={`Amount for ${name}`}
                    className={row.amountInput}
                    value={step.value || ""}
                    onChange={(event) =>
                      updateStep(index, {
                        value: Math.max(0, Number(event.target.value) || 0),
                      })
                    }
                    onFocus={(event) => event.target.select()}
                  />
                  {usual && index > 0 && step.unit === "percent" ? (
                    <span className="text-sm text-neutral-900">%</span>
                  ) : (
                    <SegmentedToggle
                      className="h-11"
                      value={step.unit === "amount" ? "amount" : "percent"}
                      disabled={disabled}
                      options={[
                        { value: "percent", label: "%" },
                        { value: "amount", label: "$" },
                      ]}
                      onChange={(unit) => updateStep(index, { unit, value: 0 })}
                    />
                  )}
                </div>
              )}
              {amounts ? (
                <p
                  className={cn(
                    "ml-auto shrink-0 text-right text-sm font-medium text-neutral-900 @min-[42rem]:ml-0 @min-[42rem]:w-[9.5rem]",
                    !isBalance && "order-2 @min-[42rem]:order-none"
                  )}
                >
                  {formatPaymentAmount(amounts[index])}
                </p>
              ) : null}
              {isBalance ? (
                usual ? null : (
                  <span className="hidden w-11 shrink-0 @min-[42rem]:block" />
                )
              ) : (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-11 w-11 shrink-0"
                  disabled={disabled}
                  aria-label={`Remove ${name}`}
                  onClick={() =>
                    onChange(plan.filter((_, current) => current !== index))
                  }
                >
                  <X className="h-4 w-4" aria-hidden />
                </Button>
              )}
            </li>
          );
        })}
      </ol>
      <div className="flex flex-wrap gap-3">
        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={disabled || plan.length >= MAX_PAYMENT_STEPS}
          onClick={addStep}
        >
          <Plus className="h-4 w-4" aria-hidden />
          Add payment
        </Button>
        {hasDeposit ? null : (
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={disabled || plan.length >= MAX_PAYMENT_STEPS}
            onClick={addDeposit}
          >
            <Plus className="h-4 w-4" aria-hidden />
            Add deposit
          </Button>
        )}
      </div>
      {problem ? <p className="text-sm text-red-600">{problem}</p> : null}
    </div>
  );
}
