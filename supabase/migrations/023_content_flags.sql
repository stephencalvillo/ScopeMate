-- Record of requests that the content check refused (mock-up prompts, uploaded
-- photos, saved mock-ups). Used to alert the team about repeat offenders and to
-- block them from image features automatically.

CREATE TABLE IF NOT EXISTS content_flags (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  actor TEXT NOT NULL,
  user_id TEXT,
  project_id UUID,
  feature TEXT NOT NULL,
  source TEXT NOT NULL,
  categories TEXT[] NOT NULL DEFAULT '{}',
  ip_hash TEXT
);

CREATE INDEX IF NOT EXISTS content_flags_actor_created_idx
  ON content_flags (actor, created_at DESC);

-- Only the server (service role) touches this table.
ALTER TABLE content_flags ENABLE ROW LEVEL SECURITY;
