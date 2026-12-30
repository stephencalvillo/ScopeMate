-- How a contractor wants to be paid as the job progresses. An ordered list of
-- { label, unit: 'percent' | 'amount' | 'balance', value }; see
-- lib/estimates/payment-plan.ts.
-- On an estimate: null = never set, [] = the contractor chose to have none.
ALTER TABLE contractor_estimates
  ADD COLUMN IF NOT EXISTS payment_plan JSONB;

-- The contractor's usual plan, used to start new estimates.
ALTER TABLE contractor_profiles
  ADD COLUMN IF NOT EXISTS payment_plan JSONB;
