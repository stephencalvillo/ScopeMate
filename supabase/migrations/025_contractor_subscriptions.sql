-- Phase 6E: Contractor Pro subscriptions, kept in sync from Stripe webhooks.
-- Stripe is the source of truth; this table is a cache the app reads to gate Pro features.

CREATE TABLE IF NOT EXISTS contractor_subscriptions (
  user_id                 TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  stripe_customer_id      TEXT NOT NULL UNIQUE,
  stripe_subscription_id  TEXT UNIQUE,
  -- Stripe subscription status: incomplete, trialing, active, past_due,
  -- canceled, unpaid, incomplete_expired, paused. 'none' before checkout.
  status                  TEXT NOT NULL DEFAULT 'none',
  price_id                TEXT,
  current_period_end      TIMESTAMPTZ,
  cancel_at_period_end    BOOLEAN NOT NULL DEFAULT false,
  created_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at              TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Same model as every other table (migration 018): the server uses the
-- service role key, and RLS with no policies denies direct client access.
ALTER TABLE contractor_subscriptions ENABLE ROW LEVEL SECURITY;
