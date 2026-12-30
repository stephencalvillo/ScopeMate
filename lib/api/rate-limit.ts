import { createHash } from "node:crypto";
import { createServiceClient } from "@/lib/db/supabase";

/**
 * Shared, database-backed rate limits for the features that cost money (every
 * OpenAI call) and for guest project creation.
 *
 * Each feature is limited twice: per "actor" (the signed-in user, the guest
 * project or the review link) and per IP address, so making a fresh guest
 * project does not reset the count. Limits can be raised with env vars named
 * RATE_LIMIT_<FEATURE>_<ACTOR|IP>, e.g. RATE_LIMIT_MOCKUP_ACTOR=20.
 */

const HOUR = 60 * 60;
const DAY = 24 * HOUR;

type Rule = { by: "actor" | "ip"; max: number; windowSeconds: number };

const LIMITS = {
  scope: [
    { by: "actor", max: 10, windowSeconds: HOUR },
    { by: "ip", max: 30, windowSeconds: HOUR },
  ],
  follow_up: [
    { by: "actor", max: 20, windowSeconds: HOUR },
    { by: "ip", max: 60, windowSeconds: HOUR },
  ],
  mockup: [
    { by: "actor", max: 10, windowSeconds: HOUR },
    { by: "actor", max: 30, windowSeconds: DAY },
    { by: "ip", max: 20, windowSeconds: HOUR },
  ],
  estimate: [
    { by: "actor", max: 10, windowSeconds: HOUR },
    { by: "ip", max: 30, windowSeconds: HOUR },
  ],
  scope_addition: [
    { by: "actor", max: 30, windowSeconds: HOUR },
    { by: "ip", max: 60, windowSeconds: HOUR },
  ],
  estimate_change: [
    { by: "actor", max: 10, windowSeconds: HOUR },
    { by: "ip", max: 30, windowSeconds: HOUR },
  ],
  feedback: [
    { by: "actor", max: 10, windowSeconds: HOUR },
    { by: "ip", max: 20, windowSeconds: HOUR },
  ],
  guest_project: [
    { by: "ip", max: 10, windowSeconds: HOUR },
    { by: "ip", max: 30, windowSeconds: DAY },
  ],
} satisfies Record<string, Rule[]>;

export type RateLimitedFeature = keyof typeof LIMITS;

const MESSAGES: Record<RateLimitedFeature, string> = {
  scope: "You have reached the limit for scope generation.",
  follow_up: "You have reached the limit for follow-up questions.",
  mockup: "You have reached the limit for mock-ups.",
  estimate: "You have reached the limit for draft estimates.",
  scope_addition: "You have reached the limit for scope suggestions.",
  estimate_change: "You have sent a lot of changes.",
  feedback: "You have sent a lot of feedback.",
  guest_project: "Too many new projects from this network.",
};

export class RateLimitError extends Error {
  constructor(
    message: string,
    readonly retryAfterSeconds: number
  ) {
    super(message);
    this.name = "RateLimitError";
  }
}

function clientIp(request: Request): string | null {
  const forwarded = request.headers.get("x-forwarded-for");
  const ip =
    forwarded?.split(",")[0]?.trim() || request.headers.get("x-real-ip")?.trim();
  return ip || null;
}

/** IPs are hashed before storage so the table never holds raw addresses. */
function hashed(value: string) {
  return createHash("sha256").update(value).digest("hex").slice(0, 32);
}

function maxFor(feature: RateLimitedFeature, rule: Rule) {
  const override = Number(
    process.env[`RATE_LIMIT_${feature.toUpperCase()}_${rule.by.toUpperCase()}`]
  );
  return Number.isFinite(override) && override > 0 ? override : rule.max;
}

function retryMessage(seconds: number) {
  if (seconds >= 2 * HOUR) return `Try again in ${Math.ceil(seconds / HOUR)} hours.`;
  if (seconds > 90) return `Try again in ${Math.ceil(seconds / 60)} minutes.`;
  return "Try again in a minute.";
}

/**
 * Counts one use of `feature` and throws RateLimitError when any limit is
 * exceeded. If the limiter itself fails (for example the database is
 * unreachable), the request is allowed and the failure logged, so an outage in
 * the limiter never takes the feature down.
 */
export async function enforceRateLimit(
  feature: RateLimitedFeature,
  { request, actor }: { request: Request; actor?: string | null }
): Promise<void> {
  const ip = clientIp(request);
  const supabase = createServiceClient();

  for (const rule of LIMITS[feature] as Rule[]) {
    const subject =
      rule.by === "actor" ? (actor ? `a:${actor}` : null) : ip ? `ip:${hashed(ip)}` : null;
    if (!subject) continue;

    const { data, error } = await supabase.rpc("consume_rate_limit", {
      p_key: `${feature}:${rule.windowSeconds}:${subject}`,
      p_max: maxFor(feature, rule),
      p_window_seconds: rule.windowSeconds,
    });

    if (error) {
      console.error(`Rate limit check failed for ${feature}:`, error.message);
      return;
    }

    const row = Array.isArray(data) ? data[0] : data;
    if (row && row.allowed === false) {
      const retryAfter = Number(row.retry_after_seconds) || HOUR;
      throw new RateLimitError(
        `${MESSAGES[feature]} ${retryMessage(retryAfter)}`,
        retryAfter
      );
    }
  }
}
