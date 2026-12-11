import { NextResponse } from "next/server";
import { z } from "zod";
import { enforceRateLimit } from "@/lib/api/rate-limit";
import { jsonError } from "@/lib/api/response";
import { ensureUserRecord } from "@/lib/auth/clerk";
import { FEEDBACK_TYPES, sendFeedbackEmail } from "@/lib/feedback/send-feedback-email";

const feedbackSchema = z.object({
  type: z.enum(FEEDBACK_TYPES),
  message: z.string().trim().min(1, "Write a message first.").max(5000),
  pageUrl: z.string().url().max(2000).nullish(),
});

export async function POST(request: Request) {
  try {
    const user = await ensureUserRecord(request);
    const input = feedbackSchema.parse(await request.json());
    await enforceRateLimit("feedback", { request, actor: user.id });

    // Only pass on links to this site, so the email never carries an arbitrary URL.
    const origin = new URL(request.url).origin;
    const pageUrl =
      input.pageUrl && new URL(input.pageUrl).origin === origin ? input.pageUrl : null;

    await sendFeedbackEmail({
      type: input.type,
      message: input.message,
      pageUrl,
      user: { id: user.id, email: user.email, name: user.name, role: user.role },
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    return jsonError(error);
  }
}
