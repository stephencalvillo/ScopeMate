import { after, NextResponse } from "next/server";
import { jsonError } from "@/lib/api/response";
import { getOwnedProject } from "@/lib/api/project-access";
import { ensureUserRecord } from "@/lib/auth/clerk";
import { rejectSuggestion } from "@/lib/contractor/suggestions";
import { notifySuggestionDecisions } from "@/lib/contractor/change-notifications";
import { rejectSuggestionSchema } from "@/lib/validators/suggestion";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string; suggestionId: string }> }
) {
  try {
    const { id, suggestionId } = await context.params;
    const project = await getOwnedProject(id, request);
    const homeowner = await ensureUserRecord(request);
    const body = await request.json().catch(() => ({}));
    const input = rejectSuggestionSchema.parse(body);

    const suggestion = await rejectSuggestion({
      projectId: id,
      suggestionId,
      homeownerId: homeowner.id,
      reason: input.reason,
    });

    after(() =>
      notifySuggestionDecisions({
        invitationIds: [suggestion.invitation_id],
        project,
        homeowner,
        request,
      })
    );

    return NextResponse.json({ suggestion });
  } catch (error) {
    return jsonError(error);
  }
}
