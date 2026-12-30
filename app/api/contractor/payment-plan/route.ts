import { NextResponse } from "next/server";
import { jsonError } from "@/lib/api/response";
import { ensureUserRecord } from "@/lib/auth/clerk";
import {
  getContractorProfile,
  saveUsualPaymentPlan,
} from "@/lib/contractor/profile";
import { parsePaymentPlan, paymentPlanSchema } from "@/lib/estimates/payment-plan";

export async function GET(request: Request) {
  try {
    const user = await ensureUserRecord(request);
    const profile = await getContractorProfile(user.id);

    return NextResponse.json({
      plan: parsePaymentPlan(profile?.payment_plan),
      canSave: profile !== null,
    });
  } catch (error) {
    return jsonError(error);
  }
}

export async function PUT(request: Request) {
  try {
    const user = await ensureUserRecord(request);
    const body = await request.json();
    const plan = paymentPlanSchema.parse(body.plan);
    await saveUsualPaymentPlan(user.id, plan);

    return NextResponse.json({ plan });
  } catch (error) {
    return jsonError(error);
  }
}
