import {
  formatPaymentAmount,
  paymentPlanAmounts,
  paymentStepPercent,
  type PaymentPlan,
} from "@/lib/estimates/payment-plan";
import { proposalRangeFromLineItems } from "@/lib/estimates/money";
import type { EstimateLineItem } from "@/types";

/** The payments an estimate asks for. Shows nothing when it has no plan. */
export function PaymentPlanSummary({
  estimate,
  title = "Payment plan",
}: {
  estimate: {
    payment_plan?: PaymentPlan | null;
    line_items?: Pick<EstimateLineItem, "labor_cost" | "material_cost">[];
  };
  title?: string;
}) {
  const plan = estimate.payment_plan ?? [];
  const total = proposalRangeFromLineItems(estimate.line_items ?? []);
  if (plan.length === 0 || total.maxTotal <= 0) return null;

  const amounts = paymentPlanAmounts(plan, total);

  return (
    <div className="@container space-y-2">
      <h3 className="text-sm font-semibold text-neutral-900">{title}</h3>
      <ol className="divide-y divide-[var(--blueprint-line)] border-y border-[var(--blueprint-line)] text-sm text-neutral-900">
        {plan.map((step, index) => {
          const percent = paymentStepPercent(plan, index);
          return (
            <li
              key={index}
              className="flex flex-col gap-x-4 gap-y-0.5 py-2.5 @min-[20rem]:flex-row @min-[20rem]:items-baseline @min-[20rem]:justify-between"
            >
              <span className="min-w-0 [overflow-wrap:anywhere]">
                {step.label}
                {percent !== null ? ` (${percent}%)` : ""}
              </span>
              <span className="shrink-0 font-medium">
                {formatPaymentAmount(amounts[index])}
              </span>
            </li>
          );
        })}
      </ol>
      <p className="text-xs text-neutral-900">
        Payments are made directly to the contractor, not through ScopeBuddy.
      </p>
    </div>
  );
}
