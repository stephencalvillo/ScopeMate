import { after, NextResponse } from "next/server";
import { jsonError } from "@/lib/api/response";
import { getOwnedProject } from "@/lib/api/project-access";
import { ensureUserRecord } from "@/lib/auth/clerk";
import { acceptSuggestion } from "@/lib/contractor/suggestions";
import {
  notifyScopeChanged,
  notifySuggestionDecisions,
} from "@/lib/contractor/change-notifications";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string; suggestionId: string }> }
) {
  try {
    const { id, suggestionId } = await context.params;
    const project = await getOwnedProject(id, request);
    const homeowner = await ensureUserRecord(request);
    const result = await acceptSuggestion({
      projectId: id,
      suggestionId,
      homeownerId: homeowner.id,
    });

    // Each contractor whose suggestion was accepted hears about it in their
    // round summary; everyone else is told the scope changed.
    const decidedInvitationIds = [
      result.suggestion.invitation_id,
      ...result.superseded_suggestions.map((suggestion) => suggestion.invitation_id),
    ];
    after(async () => {
      await notifySuggestionDecisions({
        invitationIds: decidedInvitationIds,
        project,
        homeowner,
        request,
      });
      await notifyScopeChanged({
        project,
        editorUserId: homeowner.id,
        excludeInvitationIds: decidedInvitationIds,
        request,
      });
    });

    return NextResponse.json(result);
  } catch (error) {
    return jsonError(error);
  }
}
