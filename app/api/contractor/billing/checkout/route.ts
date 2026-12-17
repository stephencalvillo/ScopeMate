import { NextResponse } from "next/server";
import { jsonError } from "@/lib/api/response";
import { requireContractorProfile } from "@/lib/auth/contractor";
import { BillingNotConfiguredError, isBillingEnabled } from "@/lib/billing/stripe";
import {
  createContractorProCheckout,
  hasContractorPro,
} from "@/lib/billing/subscription";

export async function POST(request: Request) {
  try {
    const { user } = await requireContractorProfile();
    if (!isBillingEnabled()) throw new BillingNotConfiguredError();

    if (await hasContractorPro(user.id)) {
      return NextResponse.json(
        { error: "You already have Contractor Pro." },
        { status: 409 }
      );
    }

    const url = await createContractorProCheckout(
      user,
      new URL(request.url).origin
    );
    return NextResponse.json({ url });
  } catch (error) {
    return jsonError(error);
  }
}
