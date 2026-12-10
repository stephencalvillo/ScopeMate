import { NextResponse } from "next/server";
import { enforceRateLimit } from "@/lib/api/rate-limit";
import { jsonError } from "@/lib/api/response";
import { ForbiddenError } from "@/lib/auth/clerk";
import { assertReviewEditor } from "@/lib/contractor/review-access";
import { getReviewProjectByInvitationToken } from "@/lib/contractor/invitations";
import { generateDraftEstimateForReview } from "@/lib/ai/generate-estimate";
import { estimateIsEditable, getEstimateForReview } from "@/lib/estimates/estimates";

export async function POST(
  request: Request,
  context: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await context.params;
    await assertReviewEditor(token, request);
    const { review, project } = await getReviewProjectByInvitationToken(token, request);
    if (review.status !== "in_progress") {
      throw new ForbiddenError("This review is no longer editable.");
    }
    const existing = await getEstimateForReview(review.id);

    if (existing && !estimateIsEditable(existing)) {
      throw new ForbiddenError("This proposal has already been submitted.");
    }

    await enforceRateLimit("estimate", { request, actor: `review:${review.id}` });
    const estimate = await generateDraftEstimateForReview({ review, project });
    return NextResponse.json({ estimate });
  } catch (error) {
    return jsonError(error);
  }
}
