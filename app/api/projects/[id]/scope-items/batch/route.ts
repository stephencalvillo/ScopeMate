import { NextResponse } from "next/server";
import { jsonError } from "@/lib/api/response";
import { getAccessibleProject } from "@/lib/api/project-access";
import { scheduleScopeChangeEmails } from "@/lib/contractor/change-notifications";
import { createServiceClient } from "@/lib/db/supabase";
import { createScopeItemsSchema } from "@/lib/validators/scope";

/**
 * Adds several homeowner-confirmed scope items at once (from the summary-edit
 * scan), with one scope-change notice for the whole batch.
 */
export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const project = await getAccessibleProject(id, { request });
    const { items } = createScopeItemsSchema.parse(await request.json());
    const supabase = createServiceClient();

    const { count, error: countError } = await supabase
      .from("scope_items")
      .select("*", { count: "exact", head: true })
      .eq("project_id", id)
      .eq("status", "active");
    if (countError) throw countError;

    const start = count ?? 0;
    const { data, error } = await supabase
      .from("scope_items")
      .insert(
        items.map((item, index) => ({
          project_id: id,
          category: item.category.toLowerCase(),
          text: item.text,
          source: "homeowner",
          priority: item.priority,
          status: "active",
          sort_order: start + index,
          needs_verification: item.needs_verification ?? false,
        }))
      )
      .select("*");

    if (error) throw error;
    await scheduleScopeChangeEmails(request, project);
    return NextResponse.json(data ?? [], { status: 201 });
  } catch (error) {
    return jsonError(error);
  }
}
