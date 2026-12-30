import { listInvitationsForProject } from "@/lib/contractor/invitations";
import { listReviewedScopesForProject } from "@/lib/contractor/reviewed-scopes";
import { listHomeownerSuggestions } from "@/lib/contractor/suggestions";
import type { OwnerActivityData } from "@/lib/project/owner-activity-types";

/**
 * What the Activity and Estimates tabs show, loaded with the project page so
 * the tabs open filled in. Only call this for a project the viewer owns.
 * Returns null if it can't load; the tabs then fetch their own data.
 */
export async function loadOwnerActivity(
  projectId: string
): Promise<OwnerActivityData | null> {
  try {
    const [invitations, suggestions, reviewedScopes] = await Promise.all([
      listInvitationsForProject(projectId),
      listHomeownerSuggestions(projectId),
      listReviewedScopesForProject(projectId),
    ]);
    return { invitations, suggestions, reviewedScopes };
  } catch (error) {
    console.error("Failed to load project activity:", error);
    return null;
  }
}
