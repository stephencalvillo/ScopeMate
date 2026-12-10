import { NextResponse } from "next/server";
import { enforceRateLimit } from "@/lib/api/rate-limit";
import { jsonError } from "@/lib/api/response";
import { parseContractorScopeAddition } from "@/lib/ai/parse-contractor-scope-addition";
import { assertReviewEditor } from "@/lib/contractor/review-access";
import { getReviewProjectByInvitationToken } from "@/lib/contractor/invitations";
import { createDraftSuggestion } from "@/lib/contractor/suggestions";
import { generateAddSuggestionSchema } from "@/lib/validators/suggestion";

export async function POST(
  request: Request,
  context: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await context.params;
    await assertReviewEditor(token, request);
    const body = await request.json();
    const input = generateAddSuggestionSchema.parse(body);
    const { project } = await getReviewProjectByInvitationToken(token, request);
    await enforceRateLimit("scope_addition", { request, actor: `review:${token}` });

    const parsed = await parseContractorScopeAddition({
      category: input.category,
      description: input.description,
      projectTitle: project.title,
    });

    const suggestion = await createDraftSuggestion({
      token,
      payload: {
        suggestion_type: "add",
        category: input.category,
        suggested_text: parsed.text,
        contractor_note: parsed.note,
      },
    });

    return NextResponse.json({ suggestion }, { status: 201 });
  } catch (error) {
    return jsonError(error);
  }
}
