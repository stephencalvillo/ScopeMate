import { PaymentPlanSummary } from "@/components/estimate/payment-plan-summary";
import {
  changedPrices,
  describeChange,
  totalDifferenceLabel,
  type EstimateChange,
} from "@/lib/estimates/estimate-change";
import {
  formatProposalRange,
  proposalRangeFromLineItems,
} from "@/lib/estimates/money";

type ChangeValues = Pick<
  EstimateChange,
  | "line_items"
  | "previous_line_items"
  | "payment_plan"
  | "previous_payment_plan"
>;

function totalOf(lines: ChangeValues["line_items"]) {
  const { minTotal, maxTotal } = proposalRangeFromLineItems(lines);
  return formatProposalRange(minTotal, maxTotal);
}

/** The accepted total next to the new one. */
export function EstimateChangeTotals({
  change,
}: {
  change: Pick<ChangeValues, "line_items" | "previous_line_items">;
}) {
  const difference = totalDifferenceLabel(
    change.previous_line_items,
    change.line_items
  );

  return (
    <dl className="flex flex-wrap gap-x-10 gap-y-3 text-neutral-900">
      <div>
        <dt className="text-xs font-semibold">Accepted total</dt>
        <dd className="font-display text-xl tracking-tight">
          {totalOf(change.previous_line_items) || "$0"}
        </dd>
      </div>
      <div>
        <dt className="text-xs font-semibold">New total</dt>
        <dd className="font-display text-xl tracking-tight">
          {totalOf(change.line_items) || "$0"}
          <span className="ml-2 font-sans text-sm font-medium tracking-normal">
            {difference ? `(${difference})` : "(no change)"}
          </span>
        </dd>
      </div>
    </dl>
  );
}

/** Everything a change would do: totals, changed prices and payments. */
export function EstimateChangeSummary({ change }: { change: ChangeValues }) {
  const prices = changedPrices(change.previous_line_items, change.line_items);
  const { plan: planChanged } = describeChange(change);
  const plan = change.payment_plan ?? [];

  return (
    <div className="space-y-5">
      <EstimateChangeTotals change={change} />

      {prices.length > 0 ? (
        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-neutral-900">
            What&apos;s changing
          </h3>
          <ul className="divide-y divide-[var(--blueprint-line)] border-y border-[var(--blueprint-line)] text-sm text-neutral-900">
            {prices.map((price) => (
              <li
                key={price.key}
                className="flex flex-col gap-x-6 gap-y-0.5 py-2.5 sm:flex-row sm:items-baseline sm:justify-between"
              >
                <span className="min-w-0 [overflow-wrap:anywhere]">
                  {price.label}
                </span>
                <span className="shrink-0">
                  {price.before ?? "Not priced"}
                  <span aria-hidden> → </span>
                  <span className="sr-only"> changes to </span>
                  <span className="font-semibold">
                    {price.after ?? "Removed"}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {plan.length > 0 ? (
        <PaymentPlanSummary
          title={planChanged ? "New payment plan" : "Payments at the new price"}
          estimate={{ payment_plan: plan, line_items: change.line_items }}
        />
      ) : planChanged ? (
        <p className="text-sm text-neutral-900">
          The payment plan would be removed.
        </p>
      ) : null}
    </div>
  );
}
