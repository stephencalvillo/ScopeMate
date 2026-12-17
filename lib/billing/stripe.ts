import Stripe from "stripe";

/**
 * Contractor Pro billing runs on Stripe. It stays switched off until all three
 * server env vars are set, so the app keeps working (and every contractor keeps
 * Pro features) wherever Stripe isn't configured yet, production included.
 */
export function isBillingEnabled() {
  return Boolean(
    process.env.STRIPE_SECRET_KEY?.trim() &&
      process.env.STRIPE_WEBHOOK_SECRET?.trim() &&
      process.env.STRIPE_PRICE_CONTRACTOR_PRO?.trim()
  );
}

export class BillingNotConfiguredError extends Error {
  constructor() {
    super("Billing is not set up yet.");
    this.name = "BillingNotConfiguredError";
  }
}

let client: Stripe | null = null;

export function getStripe() {
  const key = process.env.STRIPE_SECRET_KEY?.trim();
  if (!key) throw new BillingNotConfiguredError();
  client ??= new Stripe(key);
  return client;
}

export function getContractorProPriceId() {
  const priceId = process.env.STRIPE_PRICE_CONTRACTOR_PRO?.trim();
  if (!priceId) throw new BillingNotConfiguredError();
  return priceId;
}

export function getStripeWebhookSecret() {
  const secret = process.env.STRIPE_WEBHOOK_SECRET?.trim();
  if (!secret) throw new BillingNotConfiguredError();
  return secret;
}

/** True when the key is a Stripe test-mode key, so the UI can say so. */
export function isStripeTestMode() {
  return process.env.STRIPE_SECRET_KEY?.trim().startsWith("sk_test_") ?? false;
}
