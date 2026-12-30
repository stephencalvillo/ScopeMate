import { NextResponse } from "next/server";
import { z } from "zod";
import { getOwnedProject } from "@/lib/api/project-access";
import { jsonError } from "@/lib/api/response";
import { ensureUserRecord } from "@/lib/auth/clerk";
import { MAX_CHANGE_NOTE_LENGTH } from "@/lib/estimates/estimate-change";
import { decideEstimateChange } from "@/lib/estimates/estimate-changes";

const decisionSchema = z.object({
  decision: z.enum(["approve", "decline"]),
  note: z.string().trim().max(MAX_CHANGE_NOTE_LENGTH).optional(),
  updated_at: z.string().min(1),
});

/** The homeowner's answer to a change on the estimate they accepted. */
export async function POST(
  request: Request,
  context: { params: Promise<{ id: string; changeId: string }> }
) {
  try {
    const { id, changeId } = await context.params;
    const project = await getOwnedProject(id, request);
    const homeowner = await ensureUserRecord(request);
    const body = decisionSchema.parse(await request.json());
    await decideEstimateChange({
      project,
      homeowner,
      changeId,
      decision: body.decision,
      note: body.note || null,
      seenUpdatedAt: body.updated_at,
      request,
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    return jsonError(error);
  }
}
