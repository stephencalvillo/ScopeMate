-- Ties a share-link review row to the browser that opened it, so one
-- visitor gets at most one row however often they reload the link.
-- Set from the scopemate_review_viewer cookie (see proxy.ts).
ALTER TABLE contractor_invitations
  ADD COLUMN IF NOT EXISTS viewer_key TEXT;

CREATE INDEX IF NOT EXISTS contractor_invitations_project_viewer_key_idx
  ON contractor_invitations (project_id, viewer_key)
  WHERE viewer_key IS NOT NULL;
