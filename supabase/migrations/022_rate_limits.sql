-- Shared rate limits for AI features and guest project creation.
-- Counters live in the database so every server instance sees the same
-- count; the old in-memory counter reset per instance and on every restart.

CREATE TABLE IF NOT EXISTS rate_limit_counters (
  key TEXT NOT NULL,
  window_start TIMESTAMPTZ NOT NULL,
  count INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (key, window_start)
);

-- Only the server (service role) touches this table.
ALTER TABLE rate_limit_counters ENABLE ROW LEVEL SECURITY;

-- Counts one use of `p_key` in the current fixed window and says whether it is
-- within `p_max`. Atomic, so parallel requests cannot slip past the limit.
CREATE OR REPLACE FUNCTION consume_rate_limit(
  p_key TEXT,
  p_max INTEGER,
  p_window_seconds INTEGER
)
RETURNS TABLE (allowed BOOLEAN, retry_after_seconds INTEGER)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_window TIMESTAMPTZ := to_timestamp(
    floor(extract(epoch FROM now()) / p_window_seconds) * p_window_seconds
  );
  v_count INTEGER;
BEGIN
  INSERT INTO rate_limit_counters (key, window_start, count)
  VALUES (p_key, v_window, 1)
  ON CONFLICT (key, window_start)
  DO UPDATE SET count = rate_limit_counters.count + 1
  RETURNING rate_limit_counters.count INTO v_count;

  -- Occasionally clear out windows older than two days.
  IF random() < 0.01 THEN
    DELETE FROM rate_limit_counters WHERE window_start < now() - INTERVAL '2 days';
  END IF;

  RETURN QUERY SELECT
    v_count <= p_max,
    GREATEST(
      1,
      ceil(extract(epoch FROM (v_window + make_interval(secs => p_window_seconds) - now())))::INTEGER
    );
END;
$$;

REVOKE ALL ON FUNCTION consume_rate_limit(TEXT, INTEGER, INTEGER) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION consume_rate_limit(TEXT, INTEGER, INTEGER) TO service_role;
