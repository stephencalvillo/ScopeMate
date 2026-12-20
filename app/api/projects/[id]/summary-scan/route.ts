import { NextResponse } from "next/server";
import { enforceRateLimit } from "@/lib/api/rate-limit";
import { jsonError } from "@/lib/api/response";
import { getAccessibleProject } from "@/lib/api/project-access";
import { scanSummaryEditForScope } from "@/lib/ai/scan-summary-edit";
import { createServiceClient } from "@/lib/db/supabase";
import { summaryScanSchema } from "@/lib/validators/scope";

/**
 * After the homeowner edits the project summary, suggests scope items for the
 * work the edit adds. Read-only: confirmed items are saved through
 * POST /scope-items/batch.
 */
export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const project = await getAccessibleProject(id, { request });
    const input = summaryScanSchema.parse(await request.json().catch(() => ({})));

    if (input.previous_summary === input.updated_summary) {
      return NextResponse.json({ items: [] });
    }

    await enforceRateLimit("scope_addition", {
      request,
      actor: project.homeowner_id ?? `guest:${project.id}`,
    });

    const supabase = createServiceClient();
    const { data, error } = await supabase
      .from("scope_items")
      .select("category, text")
      .eq("project_id", id)
      .eq("status", "active")
      .order("sort_order", { ascending: true });
    if (error) throw error;

    const items = await scanSummaryEditForScope({
      projectTitle: project.title,
      previousSummary: input.previous_summary,
      updatedSummary: input.updated_summary,
      currentItems: data ?? [],
    });

    return NextResponse.json({ items });
  } catch (error) {
    return jsonError(error);
  }
}
