import { createHash } from "node:crypto";
import OpenAI from "openai";
import { createServiceClient } from "@/lib/db/supabase";
import { getEmailFrom, sendResendEmail } from "@/lib/email/client";
import { getTeamInbox } from "@/lib/email/team-inbox";

/**
 * Content check for everything that feeds or stores images: mock-up prompts,
 * uploaded photos and saved mock-ups. Uses OpenAI's free moderation model
 * (text and images) before anything is generated or stored.
 *
 * Flagged requests are refused with ContentFlaggedError and recorded in
 * content_flags. The team gets one email when an actor reaches ALERT_AT flags
 * in a day, and an actor with BLOCK_AT flags in a week is blocked from image
 * features until the flags age out.
 */

const MODEL = "omni-moderation-latest";
const ALERT_AT = 3;
const BLOCK_AT = 5;
const DAY_MS = 24 * 60 * 60 * 1000;

export type ContentFeature = "mockup_generate" | "mockup_save" | "photo_upload";

export type ContentActor = {
  /** Who to count flags against: the user id, or guest:<project id>. */
  actor: string;
  userId: string | null;
  projectId: string | null;
  request: Request;
};

export type ContentImage = { bytes: Buffer; mimeType: string };

export class ContentFlaggedError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ContentFlaggedError";
  }
}

const MESSAGES: Record<ContentFeature, string> = {
  mockup_generate:
    "This request can't be turned into a mock-up. Describe changes to the space, such as finishes, fixtures or layout.",
  mockup_save: "This mock-up can't be saved.",
  photo_upload:
    "This photo can't be uploaded. Use photos of the space you're planning to change.",
};

const BLOCKED_MESSAGE =
  "Image features are paused on this account because of repeated content that breaks our rules. Contact admin@scopebuddy.ai if you think this is a mistake.";

function hashed(value: string) {
  return createHash("sha256").update(value).digest("hex").slice(0, 32);
}

function clientIpHash(request: Request) {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip")?.trim();
  return ip ? hashed(ip) : null;
}

function flaggedCategories(result: OpenAI.Moderation) {
  return Object.entries(result.categories)
    .filter(([, value]) => value === true)
    .map(([name]) => name);
}

/**
 * Runs the moderation model on the text and each image. One request per item:
 * the model takes a single image per request. Returns the flagged categories,
 * empty when everything is fine. Throws only if every call failed.
 */
async function moderate(text: string | null, images: ContentImage[]) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new Error("Missing OPENAI_API_KEY");
  const openai = new OpenAI({ apiKey });

  const inputs: OpenAI.ModerationMultiModalInput[][] = [];
  if (text?.trim()) inputs.push([{ type: "text", text: text.trim() }]);
  for (const image of images) {
    inputs.push([
      {
        type: "image_url",
        image_url: { url: `data:${image.mimeType};base64,${image.bytes.toString("base64")}` },
      },
    ]);
  }
  if (inputs.length === 0) return [];

  const outcomes = await Promise.allSettled(
    inputs.map((input) => openai.moderations.create({ model: MODEL, input }))
  );

  const categories = new Set<string>();
  let failures = 0;
  for (const outcome of outcomes) {
    if (outcome.status === "rejected") {
      failures += 1;
      console.error(
        "Content check failed:",
        outcome.reason instanceof Error ? outcome.reason.message : outcome.reason
      );
      continue;
    }
    for (const result of outcome.value.results) {
      if (result.flagged) {
        const names = flaggedCategories(result);
        (names.length ? names : ["flagged"]).forEach((name) => categories.add(name));
      }
    }
  }
  if (failures === outcomes.length) throw new Error("Content check unavailable");
  return [...categories];
}

async function recentFlagCount(actor: string, sinceMs: number) {
  const supabase = createServiceClient();
  const { count, error } = await supabase
    .from("content_flags")
    .select("id", { count: "exact", head: true })
    .eq("actor", actor)
    .gte("created_at", new Date(Date.now() - sinceMs).toISOString());
  if (error) throw error;
  return count ?? 0;
}

/** Stops actors who keep sending content that breaks the rules. Fails open. */
export async function assertNotBlocked(who: ContentActor) {
  try {
    if ((await recentFlagCount(who.actor, 7 * DAY_MS)) >= BLOCK_AT) {
      throw new ContentFlaggedError(BLOCKED_MESSAGE);
    }
  } catch (error) {
    if (error instanceof ContentFlaggedError) throw error;
    console.error("Content block check failed:", error instanceof Error ? error.message : error);
  }
}

/** Records a refused request and emails the team when an actor reaches the alert level. */
export async function recordContentFlag(
  who: ContentActor,
  feature: ContentFeature,
  source: "content_check" | "openai_refusal",
  categories: string[]
) {
  try {
    const supabase = createServiceClient();
    const { error } = await supabase.from("content_flags").insert({
      actor: who.actor,
      user_id: who.userId,
      project_id: who.projectId,
      feature,
      source,
      categories,
      ip_hash: clientIpHash(who.request),
    });
    if (error) throw error;

    const today = await recentFlagCount(who.actor, DAY_MS);
    if (today === ALERT_AT) {
      await sendResendEmail({
        from: getEmailFrom(),
        to: getTeamInbox(),
        subject: `[Safety] ${who.actor} was flagged ${ALERT_AT} times today`,
        text: [
          `${who.actor} has had ${ALERT_AT} requests refused by the content check in the last 24 hours.`,
          "",
          `Latest: ${feature} (${source})`,
          `Categories: ${categories.join(", ") || "not given"}`,
          `User ID: ${who.userId ?? "guest"}`,
          `Project ID: ${who.projectId ?? "none"}`,
          "",
          `At ${BLOCK_AT} flags in a week, image features are paused for them automatically.`,
          "See the content_flags table in Supabase for the full history.",
        ].join("\n"),
      });
    }
  } catch (error) {
    console.error("Could not record content flag:", error instanceof Error ? error.message : error);
  }
}

/**
 * Checks text and images before they are generated from or stored. Throws
 * ContentFlaggedError when anything is flagged or the actor is blocked. If
 * the moderation service is down, the request goes ahead (the image model has
 * its own filter) and the failure is logged.
 */
export async function checkContent(
  who: ContentActor,
  feature: ContentFeature,
  content: { text?: string | null; images?: ContentImage[] }
) {
  await assertNotBlocked(who);

  let categories: string[];
  try {
    categories = await moderate(content.text ?? null, content.images ?? []);
  } catch (error) {
    console.error("Content check skipped:", error instanceof Error ? error.message : error);
    return;
  }

  if (categories.length > 0) {
    await recordContentFlag(who, feature, "content_check", categories);
    throw new ContentFlaggedError(MESSAGES[feature]);
  }
}

/** True when OpenAI's image model refused the request on safety grounds. */
export function isOpenAIRefusal(error: unknown) {
  return (
    error instanceof OpenAI.APIError &&
    (error.code === "moderation_blocked" ||
      /safety system|content policy|moderation/i.test(error.message))
  );
}

export function mockupRefusedMessage() {
  return MESSAGES.mockup_generate;
}

/** Builds the actor for a project request: the signed-in user, or the guest project. */
export async function contentActorFor(
  request: Request,
  projectId: string
): Promise<ContentActor> {
  const { resolveClerkUserId } = await import("@/lib/auth/clerk");
  const userId = await resolveClerkUserId(request).catch(() => null);
  return {
    actor: userId ?? `guest:${projectId}`,
    userId,
    projectId,
    request,
  };
}
