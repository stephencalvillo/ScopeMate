import { NextResponse } from "next/server";
import { enforceRateLimit } from "@/lib/api/rate-limit";
import { jsonError } from "@/lib/api/response";
import { getAccessibleProject } from "@/lib/api/project-access";
import { generateFollowUpQuestionsForProject } from "@/lib/ai/generate-follow-up";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const project = await getAccessibleProject(id, { request });
    await enforceRateLimit("follow_up", {
      request,
      actor: project.homeowner_id ?? `guest:${project.id}`,
    });
    const questions = await generateFollowUpQuestionsForProject(project);
    return NextResponse.json({ questions });
  } catch (error) {
    return jsonError(error);
  }
}
