import { NextResponse } from "next/server";
import { jsonError } from "@/lib/api/response";
import { assertReviewEditor } from "@/lib/contractor/review-access";
import { getReviewProjectByInvitationToken } from "@/lib/contractor/invitations";
import { updateSubmittedPaymentPlan } from "@/lib/estimates/estimates";
import { paymentPlanSchema } from "@/lib/estimates/payment-plan";

/** Changes the payment plan on an estimate that is waiting for a decision. */
export async function PUT(
  request: Request,
  context: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await context.params;
    await assertReviewEditor(token, request);
    const { review } = await getReviewProjectByInvitationToken(token, request);
    const body = await request.json();
    const plan = paymentPlanSchema.parse(body.plan);
    const estimate = await updateSubmittedPaymentPlan(review, plan);

    return NextResponse.json({ estimate });
  } catch (error) {
    return jsonError(error);
  }
}
