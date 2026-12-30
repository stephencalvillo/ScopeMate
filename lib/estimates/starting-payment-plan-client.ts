import {
  STARTER_PAYMENT_PLAN,
  type PaymentPlan,
} from "@/lib/estimates/payment-plan";

/** The contractor's usual plan if they saved one, otherwise the starter one. */
export async function fetchStartingPaymentPlan(
  signedInFetch: (path: string) => Promise<Response>
): Promise<PaymentPlan> {
  try {
    const response = await signedInFetch("/api/contractor/payment-plan");
    const usual: PaymentPlan | null = response.ok
      ? ((await response.json()).plan ?? null)
      : null;
    return usual?.length ? usual : STARTER_PAYMENT_PLAN;
  } catch {
    return STARTER_PAYMENT_PLAN;
  }
}
