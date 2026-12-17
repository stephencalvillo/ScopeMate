import type Stripe from "stripe";
import { ForbiddenError } from "@/lib/auth/clerk";
import { createServiceClient } from "@/lib/db/supabase";
import {
  getContractorProPriceId,
  getStripe,
  isBillingEnabled,
} from "@/lib/billing/stripe";
import type { User } from "@/types";

export type ContractorSubscription = {
  user_id: string;
  stripe_customer_id: string;
  stripe_subscription_id: string | null;
  status: string;
  price_id: string | null;
  current_period_end: string | null;
  cancel_at_period_end: boolean;
};

/** Stripe statuses that keep Pro features on. past_due keeps access while Stripe retries the card. */
const PRO_STATUSES = new Set(["active", "trialing", "past_due"]);

export function isProStatus(status: string | null | undefined) {
  return Boolean(status && PRO_STATUSES.has(status));
}

export async function getContractorSubscription(
  userId: string
): Promise<ContractorSubscription | null> {
  const supabase = createServiceClient();
  const { data, error } = await supabase
    .from("contractor_subscriptions")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle();

  if (error) throw error;
  return (data as ContractorSubscription | null) ?? null;
}

/**
 * Whether this contractor can use Pro features. When billing isn't configured
 * everyone keeps Pro, so nothing is locked before Contractor Pro launches.
 */
export async function hasContractorPro(userId: string) {
  if (!isBillingEnabled()) return true;
  const subscription = await getContractorSubscription(userId);
  return isProStatus(subscription?.status);
}

export class ContractorProRequiredError extends ForbiddenError {
  constructor() {
    super("Saving rates needs Contractor Pro.");
  }
}

export async function requireContractorPro(userId: string) {
  if (!(await hasContractorPro(userId))) {
    throw new ContractorProRequiredError();
  }
}

/** Finds or creates this contractor's Stripe customer and remembers it. */
export async function getOrCreateStripeCustomer(user: User) {
  const existing = await getContractorSubscription(user.id);
  if (existing?.stripe_customer_id) return existing.stripe_customer_id;

  const stripe = getStripe();
  const customer = await stripe.customers.create({
    email: user.email,
    name: user.name ?? undefined,
    metadata: { user_id: user.id },
  });

  const supabase = createServiceClient();
  const { error } = await supabase.from("contractor_subscriptions").insert({
    user_id: user.id,
    stripe_customer_id: customer.id,
  });

  if (error) {
    // Another request created the row first: use its customer instead.
    const raced = await getContractorSubscription(user.id);
    if (raced?.stripe_customer_id) return raced.stripe_customer_id;
    throw error;
  }

  return customer.id;
}

export async function createContractorProCheckout(
  user: User,
  origin: string
) {
  const stripe = getStripe();
  const customerId = await getOrCreateStripeCustomer(user);

  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    customer: customerId,
    client_reference_id: user.id,
    line_items: [{ price: getContractorProPriceId(), quantity: 1 }],
    subscription_data: { metadata: { user_id: user.id } },
    allow_promotion_codes: false,
    success_url: `${origin}/contractor/billing?checkout=success`,
    cancel_url: `${origin}/contractor/billing?checkout=canceled`,
  });

  if (!session.url) throw new Error("Stripe did not return a checkout URL.");
  return session.url;
}

export async function createContractorBillingPortal(
  user: User,
  origin: string
) {
  const subscription = await getContractorSubscription(user.id);
  if (!subscription?.stripe_customer_id) {
    throw new ForbiddenError("No billing account yet.");
  }

  const session = await getStripe().billingPortal.sessions.create({
    customer: subscription.stripe_customer_id,
    return_url: `${origin}/contractor/billing`,
  });

  return session.url;
}

function periodEndOf(subscription: Stripe.Subscription) {
  // Since the 2025 API versions the billing period lives on each item.
  const ends = subscription.items.data
    .map((item) => item.current_period_end)
    .filter((value): value is number => typeof value === "number");
  if (ends.length === 0) return null;
  return new Date(Math.max(...ends) * 1000).toISOString();
}

async function resolveUserId(subscription: Stripe.Subscription) {
  const fromMetadata = subscription.metadata?.user_id;
  if (fromMetadata) return fromMetadata;

  const customerId =
    typeof subscription.customer === "string"
      ? subscription.customer
      : subscription.customer.id;
  const supabase = createServiceClient();
  const { data, error } = await supabase
    .from("contractor_subscriptions")
    .select("user_id")
    .eq("stripe_customer_id", customerId)
    .maybeSingle();

  if (error) throw error;
  return (data?.user_id as string | undefined) ?? null;
}

/**
 * Copies a Stripe subscription into contractor_subscriptions. Safe to run more
 * than once for the same event: it always writes Stripe's current state.
 */
export async function syncSubscriptionFromStripe(
  subscription: Stripe.Subscription
) {
  const userId = await resolveUserId(subscription);
  if (!userId) {
    console.warn(
      `[billing] No ScopeBuddy user for Stripe subscription ${subscription.id}`
    );
    return;
  }

  const customerId =
    typeof subscription.customer === "string"
      ? subscription.customer
      : subscription.customer.id;

  // A late event about an old, ended subscription must not switch off a newer
  // one the contractor is paying for.
  const current = await getContractorSubscription(userId);
  if (
    current?.stripe_subscription_id &&
    current.stripe_subscription_id !== subscription.id &&
    isProStatus(current.status) &&
    !isProStatus(subscription.status)
  ) {
    return;
  }

  const supabase = createServiceClient();
  const { error } = await supabase.from("contractor_subscriptions").upsert(
    {
      user_id: userId,
      stripe_customer_id: customerId,
      stripe_subscription_id: subscription.id,
      status: subscription.status,
      price_id: subscription.items.data[0]?.price.id ?? null,
      current_period_end: periodEndOf(subscription),
      cancel_at_period_end: subscription.cancel_at_period_end,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id" }
  );

  if (error) throw error;
}
