import { NextResponse } from "next/server";
import { jsonError } from "@/lib/api/response";
import { requireContractorProfile } from "@/lib/auth/contractor";
import { BillingNotConfiguredError, isBillingEnabled } from "@/lib/billing/stripe";
import { createContractorBillingPortal } from "@/lib/billing/subscription";

export async function POST(request: Request) {
  try {
    const { user } = await requireContractorProfile();
    if (!isBillingEnabled()) throw new BillingNotConfiguredError();

    const url = await createContractorBillingPortal(
      user,
      new URL(request.url).origin
    );
    return NextResponse.json({ url });
  } catch (error) {
    return jsonError(error);
  }
}
