import { NextResponse } from "next/server";
import { enforceRateLimit } from "@/lib/api/rate-limit";
import { jsonError } from "@/lib/api/response";
import { getReviewProjectByInvitationToken } from "@/lib/contractor/invitations";
import { assertReviewEditor } from "@/lib/contractor/review-access";
import { estimateChangeInputSchema } from "@/lib/estimates/estimate-change";
import {
  proposeEstimateChange,
  withdrawEstimateChange,
} from "@/lib/estimates/estimate-changes";

type Context = { params: Promise<{ token: string }> };

/** Proposes a change to an accepted estimate, or edits the waiting one. */
export async function PUT(request: Request, context: Context) {
  try {
    const { token } = await context.params;
    await assertReviewEditor(token, request);
    const { review, invitation, project } =
      await getReviewProjectByInvitationToken(token, request);
    const input = estimateChangeInputSchema.parse(await request.json());
    await enforceRateLimit("estimate_change", {
      request,
      actor: invitation.id,
    });

    return NextResponse.json({
      change: await proposeEstimateChange({
        review,
        invitation,
        project,
        input,
        request,
      }),
    });
  } catch (error) {
    return jsonError(error);
  }
}

/** Withdraws the change that is waiting for an answer. */
export async function DELETE(request: Request, context: Context) {
  try {
    const { token } = await context.params;
    await assertReviewEditor(token, request);
    const { review } = await getReviewProjectByInvitationToken(token, request);
    await withdrawEstimateChange(review);

    return NextResponse.json({ ok: true });
  } catch (error) {
    return jsonError(error);
  }
}
