-- When each contractor was last emailed about suggestion decisions and about
-- scope changes, so a burst of edits sends one email instead of many.

ALTER TABLE contractor_invitations
  ADD COLUMN IF NOT EXISTS suggestions_notified_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS scope_change_notified_at TIMESTAMPTZ;
