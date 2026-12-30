-- Price or payment plan changes a contractor proposes on an accepted estimate.
-- The accepted estimate stays in force until the homeowner approves, and every
-- change is kept, so both sides have a record.
CREATE TABLE IF NOT EXISTS estimate_changes (
  id                     UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id             UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  estimate_id            UUID NOT NULL REFERENCES contractor_estimates(id) ON DELETE CASCADE,
  invitation_id          UUID NOT NULL REFERENCES contractor_invitations(id) ON DELETE CASCADE,
  status                 TEXT NOT NULL DEFAULT 'pending'
                         CHECK (status IN ('pending', 'approved', 'declined', 'withdrawn')),
  reason                 TEXT NOT NULL,
  -- Full price lists: { scope_item_id, description, labor_cost, material_cost }.
  line_items             JSONB NOT NULL,
  previous_line_items    JSONB NOT NULL,
  payment_plan           JSONB,
  previous_payment_plan  JSONB,
  homeowner_note         TEXT,
  created_at             TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at             TIMESTAMPTZ NOT NULL DEFAULT now(),
  decided_at             TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_estimate_changes_estimate
  ON estimate_changes(estimate_id);

-- One change at a time can be waiting for an answer.
CREATE UNIQUE INDEX IF NOT EXISTS idx_estimate_changes_one_pending
  ON estimate_changes(estimate_id) WHERE status = 'pending';

-- Same as the other tables: only the server's service role gets in.
ALTER TABLE estimate_changes ENABLE ROW LEVEL SECURITY;

-- Approves a change and puts its prices on the estimate in one step, so an
-- estimate can never be left half updated. Returns false, changing nothing, if
-- the change was edited, withdrawn or decided since the homeowner saw it.
CREATE OR REPLACE FUNCTION approve_estimate_change(
  p_change_id UUID,
  p_seen_updated_at TIMESTAMPTZ,
  p_note TEXT
) RETURNS BOOLEAN
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  v_change estimate_changes%ROWTYPE;
BEGIN
  SELECT * INTO v_change
  FROM estimate_changes
  WHERE id = p_change_id
    AND status = 'pending'
    AND updated_at = p_seen_updated_at
  FOR UPDATE;
  IF NOT FOUND THEN RETURN FALSE; END IF;

  PERFORM 1 FROM contractor_estimates
  WHERE id = v_change.estimate_id AND status = 'accepted'
  FOR UPDATE;
  IF NOT FOUND THEN RETURN FALSE; END IF;

  DELETE FROM estimate_line_items WHERE estimate_id = v_change.estimate_id;

  -- A scope item removed since then leaves its price without a link.
  INSERT INTO estimate_line_items
    (estimate_id, scope_item_id, description, labor_cost, material_cost, total, sort_order)
  SELECT
    v_change.estimate_id,
    scope_items.id,
    line.value->>'description',
    (line.value->>'labor_cost')::NUMERIC,
    (line.value->>'material_cost')::NUMERIC,
    GREATEST((line.value->>'labor_cost')::NUMERIC, (line.value->>'material_cost')::NUMERIC),
    (line.position - 1)::INTEGER
  FROM jsonb_array_elements(v_change.line_items) WITH ORDINALITY AS line(value, position)
  LEFT JOIN scope_items
    ON scope_items.id = NULLIF(line.value->>'scope_item_id', '')::UUID
    AND scope_items.project_id = v_change.project_id;

  UPDATE contractor_estimates
  SET total = (
        SELECT COALESCE(SUM(total), 0) FROM estimate_line_items
        WHERE estimate_id = v_change.estimate_id
      ),
      payment_plan = v_change.payment_plan,
      updated_at = now()
  WHERE id = v_change.estimate_id;

  UPDATE estimate_changes
  SET status = 'approved', homeowner_note = p_note, decided_at = now()
  WHERE id = v_change.id;

  RETURN TRUE;
END;
$$;

REVOKE ALL ON FUNCTION approve_estimate_change(UUID, TIMESTAMPTZ, TEXT) FROM PUBLIC;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'service_role') THEN
    REVOKE ALL ON FUNCTION approve_estimate_change(UUID, TIMESTAMPTZ, TEXT) FROM anon, authenticated;
    GRANT EXECUTE ON FUNCTION approve_estimate_change(UUID, TIMESTAMPTZ, TEXT) TO service_role;
  END IF;
END $$;
