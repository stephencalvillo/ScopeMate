import { z } from "zod";
import { formatProposalRange } from "@/lib/estimates/money";

export const MAX_PAYMENT_STEPS = 10;

/**
 * One payment. The last step is always the "balance": whatever the other
 * steps leave. That way a plan always adds up to the total, including when the
 * estimate is a price range or the total changes.
 */
export type PaymentPlanStep = {
  label: string;
  unit: "percent" | "amount" | "balance";
  value: number;
};

export type PaymentPlan = PaymentPlanStep[];

export type PaymentPlanTotal = { minTotal: number; maxTotal: number };

/** The deposit always has this name, so it isn't typed in. */
export const DEPOSIT_LABEL = "Deposit on acceptance";

export const STARTER_PAYMENT_PLAN: PaymentPlan = [
  { label: DEPOSIT_LABEL, unit: "percent", value: 10 },
  { label: "Rough work complete", unit: "percent", value: 40 },
  { label: "Finishes installed", unit: "percent", value: 40 },
  { label: "Final walkthrough", unit: "balance", value: 0 },
];

/** What's wrong with a plan, in words for the contractor. Null when it's fine. */
export function paymentPlanProblem(
  plan: PaymentPlan,
  total?: PaymentPlanTotal | null
): string | null {
  if (plan.length === 0) return null;

  if (plan.some((step) => !step.label.trim())) {
    return "Give each payment a name.";
  }

  const steps = plan.slice(0, -1);
  if (
    plan[plan.length - 1].unit !== "balance" ||
    steps.some((step) => step.unit === "balance")
  ) {
    return "The last payment has to be the remaining balance.";
  }
  if (steps.some((step) => !(step.value > 0))) {
    return "Enter an amount for each payment.";
  }

  const percent = steps.reduce(
    (sum, step) => sum + (step.unit === "percent" ? step.value : 0),
    0
  );
  if (percent >= 100) {
    return "Payments before the last one have to be less than 100%.";
  }

  if (total && total.maxTotal > 0) {
    // Fixed amounts have to fit even at the low end of a range.
    const last = paymentPlanAmounts(plan, total)[plan.length - 1];
    if (last.minTotal <= 0) {
      return "These payments add up to more than the estimate. Lower one so something is left for the last payment.";
    }
  }

  return null;
}

/**
 * What's wrong with a usual plan. It is used on jobs of every size, so only
 * the first payment (the deposit) can be a dollar amount.
 */
export function usualPaymentPlanProblem(plan: PaymentPlan): string | null {
  const problem = paymentPlanProblem(plan);
  if (problem) return problem;
  return plan.slice(1).some((step) => step.unit === "amount")
    ? "Use a percentage for every payment after the deposit."
    : null;
}

/** Turns one estimate's plan into a usual plan, using the middle of a range. */
export function toUsualPaymentPlan(
  plan: PaymentPlan,
  { minTotal, maxTotal }: PaymentPlanTotal
): PaymentPlan {
  const middle = (minTotal + maxTotal) / 2;
  if (middle <= 0) return plan;
  return plan.map((step, index) =>
    index > 0 && step.unit === "amount"
      ? {
          ...step,
          unit: "percent",
          value: Math.round((step.value / middle) * 1000) / 10,
        }
      : step
  );
}

/** What each step comes to, in whole dollars, always adding up to the total. */
export function paymentPlanAmounts(
  plan: PaymentPlan,
  { minTotal, maxTotal }: PaymentPlanTotal
): PaymentPlanTotal[] {
  const split = (total: number) => {
    const goal = Math.round(total);
    let used = 0;
    return plan.map((step) => {
      if (step.unit === "balance") return goal - used;
      const amount = Math.round(
        step.unit === "percent" ? (goal * step.value) / 100 : step.value
      );
      used += amount;
      return amount;
    });
  };

  const low = split(minTotal);
  const high = split(maxTotal);
  return plan.map((_, index) => ({ minTotal: low[index], maxTotal: high[index] }));
}

export function formatPaymentAmount({ minTotal, maxTotal }: PaymentPlanTotal) {
  return formatProposalRange(minTotal, maxTotal) || "—";
}

/** The share of the total a step stands for, when it is a fixed share. */
export function paymentStepPercent(plan: PaymentPlan, index: number) {
  const step = plan[index];
  if (step.unit === "percent") return step.value;
  if (step.unit === "amount") return null;

  const others = plan.filter((_, other) => other !== index);
  if (others.some((other) => other.unit !== "percent")) return null;
  const left = 100 - others.reduce((sum, other) => sum + other.value, 0);
  return Math.round(left * 100) / 100;
}

export const paymentPlanSchema = z
  .array(
    z.object({
      label: z.string().trim().min(1, "Give each payment a name.").max(80),
      unit: z.enum(["percent", "amount", "balance"]),
      value: z.number().min(0).max(99_999_999),
    })
  )
  .max(MAX_PAYMENT_STEPS)
  .superRefine((plan, context) => {
    const problem = paymentPlanProblem(plan);
    if (problem) context.addIssue({ code: "custom", message: problem });
  });

/** Reads a stored plan. Null when there is none or it can't be understood. */
export function parsePaymentPlan(value: unknown): PaymentPlan | null {
  const parsed = paymentPlanSchema.safeParse(value);
  return parsed.success ? parsed.data : null;
}
