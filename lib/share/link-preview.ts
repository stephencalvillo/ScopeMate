import { createServiceClient } from "@/lib/db/supabase";
import { formatProjectLocation } from "@/lib/location/parse";
import { formatCategoryLabel } from "@/lib/utils";

export type ShareLinkPreview = {
  title: string;
  location: string;
  categories: { name: string; items: string[] }[];
};

/**
 * What a link preview (iMessage, Slack, email) shows for a review link: the
 * project name, its city and the first few scope categories. It reads only;
 * unlike opening the page, it does not count as a view of the link.
 */
export async function getShareLinkPreview(
  token: string
): Promise<ShareLinkPreview | null> {
  try {
    const supabase = createServiceClient();
    let projectId: string | null = null;

    const { data: shared } = await supabase
      .from("projects")
      .select("id, share_expires_at")
      .eq("share_token", token)
      .eq("share_enabled", true)
      .maybeSingle();
    if (
      shared &&
      !(shared.share_expires_at && new Date(shared.share_expires_at) < new Date())
    ) {
      projectId = shared.id as string;
    }

    if (!projectId) {
      const { data: invitation } = await supabase
        .from("contractor_invitations")
        .select("project_id")
        .eq("invitation_token", token)
        .maybeSingle();
      projectId = (invitation?.project_id as string | undefined) ?? null;
    }
    if (!projectId) return null;

    const { data: project } = await supabase
      .from("projects")
      .select("title, location, city, zip")
      .eq("id", projectId)
      .maybeSingle();
    if (!project) return null;

    const { data: items } = await supabase
      .from("scope_items")
      .select("category, text")
      .eq("project_id", projectId)
      .eq("status", "active")
      .order("sort_order", { ascending: true })
      .limit(60);

    const byCategory = new Map<string, string[]>();
    for (const item of items ?? []) {
      const name = formatCategoryLabel(item.category as string);
      const list = byCategory.get(name) ?? [];
      list.push(item.text as string);
      byCategory.set(name, list);
    }

    return {
      title: (project.title as string | null)?.trim() || "Project scope",
      location: formatProjectLocation({
        location: project.location as string | null,
        city: (project.city as string | null) ?? "",
        zip: (project.zip as string | null) ?? "",
      }),
      categories: [...byCategory].map(([name, list]) => ({ name, items: list })),
    };
  } catch {
    return null;
  }
}
