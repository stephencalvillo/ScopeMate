import { NextResponse } from "next/server";
import type Stripe from "stripe";
import {
  getStripe,
  getStripeWebhookSecret,
  isBillingEnabled,
} from "@/lib/billing/stripe";
import { syncSubscriptionFromStripe } from "@/lib/billing/subscription";

/**
 * Stripe → ScopeBuddy subscription sync. Every handled event re-reads the
 * subscription from Stripe and writes its current state, so retries and
 * out-of-order deliveries settle on the right status.
 */
export async function POST(request: Request) {
  if (!isBillingEnabled()) {
    return NextResponse.json({ error: "Billing is not set up." }, { status: 503 });
  }

  const signature = request.headers.get("stripe-signature");
  if (!signature) {
    return NextResponse.json({ error: "Missing signature." }, { status: 400 });
  }

  const stripe = getStripe();
  let event: Stripe.Event;

  try {
    const payload = await request.text();
    event = stripe.webhooks.constructEvent(
      payload,
      signature,
      getStripeWebhookSecret()
    );
  } catch {
    return NextResponse.json({ error: "Invalid signature." }, { status: 400 });
  }

  try {
    const subscriptionId = subscriptionIdFromEvent(event);
    if (subscriptionId) {
      const subscription = await stripe.subscriptions.retrieve(subscriptionId);
      await syncSubscriptionFromStripe(subscription);
    }
    return NextResponse.json({ received: true });
  } catch (error) {
    console.error(`[billing] Failed to handle Stripe event ${event.id}`, error);
    // A 500 makes Stripe retry the event later.
    return NextResponse.json({ error: "Webhook handling failed." }, { status: 500 });
  }
}

function idOf(value: string | { id: string } | null | undefined) {
  if (!value) return null;
  return typeof value === "string" ? value : value.id;
}

function subscriptionIdFromEvent(event: Stripe.Event): string | null {
  switch (event.type) {
    case "checkout.session.completed": {
      const session = event.data.object;
      return session.mode === "subscription" ? idOf(session.subscription) : null;
    }
    case "customer.subscription.created":
    case "customer.subscription.updated":
    case "customer.subscription.deleted":
    case "customer.subscription.paused":
    case "customer.subscription.resumed":
      return event.data.object.id;
    case "invoice.paid":
    case "invoice.payment_failed": {
      const invoice = event.data.object;
      return idOf(invoice.parent?.subscription_details?.subscription);
    }
    default:
      return null;
  }
}
