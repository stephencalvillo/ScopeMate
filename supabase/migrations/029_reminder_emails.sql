-- When the contractor was reminded about an unanswered project, and when the
-- homeowner was reminded about an unanswered estimate. Each is sent once.

ALTER TABLE contractor_invitations
  ADD COLUMN IF NOT EXISTS contractor_reminded_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS homeowner_reminded_at TIMESTAMPTZ;
