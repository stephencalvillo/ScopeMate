import { NextResponse } from "next/server";
import { jsonError } from "@/lib/api/response";
import { requireAdmin } from "@/lib/auth/admin";
import { getPreviewProjectApiData } from "@/lib/admin/fixtures";
import { getScreenById } from "@/lib/admin/screen-catalog";
import { parsePreviewKey } from "@/lib/admin/screen-states";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const noStoreHeaders = { "Cache-Control": "no-store" };

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ screenId: string }> }
) {
  try {
    await requireAdmin(_request);
    const { screenId: previewKey } = await params;
    const { screenId, stateId } = parsePreviewKey(previewKey);
    const screen = getScreenById(screenId);

    if (screen?.id !== "homeowner-project-detail") {
      return NextResponse.json({ error: "Preview not found." }, { status: 404 });
    }

    const data = getPreviewProjectApiData(stateId);

    return NextResponse.json(
      { reviewed_scopes: data.reviewedScopes },
      { headers: noStoreHeaders }
    );
  } catch (error) {
    const response = jsonError(error);
    response.headers.set("Cache-Control", "no-store");
    return response;
  }
}
