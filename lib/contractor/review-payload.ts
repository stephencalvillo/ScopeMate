import { isContractorCreatedProject } from "@/lib/api/project-access";
import { getReviewProjectByInvitationToken } from "@/lib/contractor/invitations";
import { isShareLinkInvitation } from "@/lib/contractor/project-share";
import { canEditReview } from "@/lib/contractor/review-access";
import { listContractorActionableSuggestions } from "@/lib/contractor/suggestions";
import { createServiceClient } from "@/lib/db/supabase";
import { getEstimateForReview } from "@/lib/estimates/estimates";
import { loadProjectReadinessSummary } from "@/lib/project/readiness-summary";
import { listProjectPhotosWithUrls } from "@/lib/storage/photos";

async function loadSharedPhotos(projectId: string) {
  const rows = await listProjectPhotosWithUrls(projectId);
  return rows.map((photo) => ({
    id: photo.id,
    file_name: photo.file_name,
    url: photo.url,
    photo_type:
      "photo_type" in photo
        ? ((photo as { photo_type?: string }).photo_type ?? "current")
        : "current",
  }));
}

async function loadInviterName(userId: string) {
  const { data } = await createServiceClient()
    .from("users")
    .select("name, email")
    .eq("id", userId)
    .maybeSingle();
  return data?.name?.trim() || data?.email?.trim() || "A homeowner";
}

/** Everything the contractor's review page shows. Counts as opening the link. */
export async function loadReviewPayload(token: string, request?: Request) {
  const { invitation, review, project } =
    await getReviewProjectByInvitationToken(token, request);

  const [photos, suggestions, estimate, can_edit, homeowner_name] =
    await Promise.all([
      loadSharedPhotos(project.id),
      listContractorActionableSuggestions(invitation.id, review),
      getEstimateForReview(review.id),
      canEditReview(token, invitation, request),
      loadInviterName(invitation.invited_by),
    ]);
  const readiness = await loadProjectReadinessSummary(
    project.id,
    project,
    photos
  );

  return {
    invitation,
    review,
    project,
    photos,
    readiness,
    suggestions,
    estimate,
    can_edit,
    is_share_link: isShareLinkInvitation(invitation, project),
    is_contractor_client_project: isContractorCreatedProject(project),
    homeowner_name,
  };
}

export type ReviewPayload = Awaited<ReturnType<typeof loadReviewPayload>>;
