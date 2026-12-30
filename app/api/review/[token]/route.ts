import { NextResponse } from "next/server";
import { jsonError } from "@/lib/api/response";
import { loadReviewPayload } from "@/lib/contractor/review-payload";

export async function GET(
  request: Request,
  context: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await context.params;
    return NextResponse.json(await loadReviewPayload(token, request));
  } catch (error) {
    return jsonError(error);
  }
}
