import { NextResponse } from "next/server";
import { jsonError } from "@/lib/api/response";
import { getAccessibleProject, getOwnedProject } from "@/lib/api/project-access";
import { createServiceClient } from "@/lib/db/supabase";
import { getAccessibleProjectWithScope } from "@/lib/db/projects";
import { getProjectAcceptedProposalSummary } from "@/lib/estimates/proposal-decision";
import { updateProjectSchema } from "@/lib/validators/project";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const project = await getAccessibleProjectWithScope(id, { request });

    if (!project) {
      return NextResponse.json({ error: "Project not found." }, { status: 404 });
    }

    const acceptedProposal =
      project.accepted_estimate_id != null
        ? await getProjectAcceptedProposalSummary(project.id)
        : null;

    return NextResponse.json({
      ...project,
      accepted_proposal: acceptedProposal,
    });
  } catch (error) {
    return jsonError(error);
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await request.json();
    const input = updateProjectSchema.parse(body);

    if (input.status !== undefined) {
      await getOwnedProject(id, request);
    } else {
      await getAccessibleProject(id, { request });
    }

    const supabase = createServiceClient();

    const { data, error } = await supabase
      .from("projects")
      .update(input)
      .eq("id", id)
      .select("*")
      .single();

    if (error) throw error;
    return NextResponse.json(data);
  } catch (error) {
    return jsonError(error);
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    await getOwnedProject(id, request);
    const supabase = createServiceClient();

    const { error } = await supabase.from("projects").delete().eq("id", id);
    if (error) throw error;

    return NextResponse.json({ success: true });
  } catch (error) {
    return jsonError(error);
  }
}
