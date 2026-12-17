import { NextResponse } from "next/server";
import { jsonError } from "@/lib/api/response";
import { requireContractorProfile } from "@/lib/auth/contractor";
import { isBillingEnabled, isStripeTestMode } from "@/lib/billing/stripe";
import {
  getContractorSubscription,
  isProStatus,
} from "@/lib/billing/subscription";

export async function GET() {
  try {
    const { user } = await requireContractorProfile();

    if (!isBillingEnabled()) {
      return NextResponse.json({
        billingEnabled: false,
        testMode: false,
        pro: true,
        subscription: null,
      });
    }

    const subscription = await getContractorSubscription(user.id);
    return NextResponse.json({
      billingEnabled: true,
      testMode: isStripeTestMode(),
      pro: isProStatus(subscription?.status),
      subscription: subscription
        ? {
            status: subscription.status,
            current_period_end: subscription.current_period_end,
            cancel_at_period_end: subscription.cancel_at_period_end,
            has_customer: Boolean(subscription.stripe_customer_id),
          }
        : null,
    });
  } catch (error) {
    return jsonError(error);
  }
}
