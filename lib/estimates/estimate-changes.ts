import "server-only";

import { ForbiddenError, NotFoundError } from "@/lib/auth/clerk";
import { displayContractorName } from "@/lib/contractor/display-contractor";
import { isShareLinkPlaceholder } from "@/lib/contractor/project-share";
import { isMissingTableError } from "@/lib/db/errors";
import { createServiceClient } from "@/lib/db/supabase";
import {
  sendEstimateChangeDecidedEmail,
  sendEstimateChangeProposedEmail,
} from "@/lib/email/send-contractor-emails";
import {
  describeChange,
  type EstimateChange,
  type EstimateChangeInput,
  type EstimateChangeLine,
} from "@/lib/estimates/estimate-change";
import { getEstimateForReview } from "@/lib/estimates/estimates";
import {
  formatProposalRange,
  normalizeEstimateRangeStorage,
  proposalRangeFromLineItems,
} from "@/lib/estimates/money";
import { paymentPlanProblem } from "@/lib/estimates/payment-plan";
import type {
  ContractorInvitation,
  ContractorReview,
  Project,
  User,
} from "@/types";

const NOT_ACCEPTED_MESSAGE =
  "Changes can only be proposed on an accepted estimate.";

function totalLabel(lines: EstimateChangeLine[]) {
  const { minTotal, maxTotal } = proposalRangeFromLineItems(lines);
  return formatProposalRange(minTotal, maxTotal);
}

/** Every change on an estimate, newest first. Withdrawn ones are left out. */
export async function listEstimateChanges(
  estimateId: string
): Promise<EstimateChange[]> {
  const { data, error } = await createServiceClient()
    .from("estimate_changes")
    .select("*")
    .eq("estimate_id", estimateId)
    .neq("status", "withdrawn")
    .order("created_at", { ascending: false });

  if (error) {
    // Before migration 028 there is no table, so there are no changes.
    if (isMissingTableError(error)) return [];
    throw error;
  }
  return (data ?? []) as EstimateChange[];
}

/** Proposes a change, or updates the one still waiting for an answer. */
export async function proposeEstimateChange({
  review,
  invitation,
  project,
  input,
  request,
}: {
  review: ContractorReview;
  invitation: ContractorInvitation;
  project: Pick<Project, "id" | "title" | "homeowner_id">;
  input: EstimateChangeInput;
  request?: Request;
}) {
  if (!project.homeowner_id) {
    throw new ForbiddenError("This project has no homeowner to approve it yet.");
  }
  const estimate = await getEstimateForReview(review.id);
  if (!estimate || estimate.status !== "accepted") {
    throw new ForbiddenError(NOT_ACCEPTED_MESSAGE);
  }

  const lineItems: EstimateChangeLine[] = input.line_items
    .map((line) => ({
      scope_item_id: line.scope_item_id,
      description: line.description,
      ...normalizeEstimateRangeStorage(line.labor_cost, line.material_cost),
    }))
    .filter((line) => line.material_cost > 0);
  if (lineItems.length === 0) {
    throw new ForbiddenError("Keep at least one price.");
  }

  const planProblem = paymentPlanProblem(
    input.payment_plan,
    proposalRangeFromLineItems(lineItems)
  );
  if (planProblem) {
    throw new ForbiddenError(`Check your payment plan. ${planProblem}`);
  }

  const values = {
    reason: input.reason,
    line_items: lineItems,
    payment_plan: input.payment_plan,
    previous_line_items: (estimate.line_items ?? []).map((line) => ({
      scope_item_id: line.scope_item_id ?? null,
      description: line.description,
      labor_cost: line.labor_cost,
      material_cost: line.material_cost,
    })),
    previous_payment_plan: estimate.payment_plan ?? null,
  };
  if (!describeChange(values).label) {
    throw new ForbiddenError("Change a price or the payment plan first.");
  }

  const supabase = createServiceClient();
  const { data: updated, error: updateError } = await supabase
    .from("estimate_changes")
    .update({ ...values, updated_at: new Date().toISOString() })
    .eq("estimate_id", estimate.id)
    .eq("status", "pending")
    .select("*")
    .maybeSingle();
  if (updateError) throw updateError;
  // The homeowner was already emailed about this one and sees the latest
  // version when they open it.
  if (updated) return updated as EstimateChange;

  const { data: created, error: createError } = await supabase
    .from("estimate_changes")
    .insert({
      ...values,
      project_id: project.id,
      estimate_id: estimate.id,
      invitation_id: invitation.id,
    })
    .select("*")
    .single();
  if (createError) throw createError;
  const change = created as EstimateChange;

  try {
    const { data: homeowner } = await supabase
      .from("users")
      .select("name, email")
      .eq("id", project.homeowner_id)
      .maybeSingle();
    if (homeowner?.email) {
      await sendEstimateChangeProposedEmail({
        to: homeowner.email,
        homeownerName: homeowner.name,
        contractorName: displayContractorName(invitation),
        projectId: project.id,
        projectTitle: project.title,
        changeLabel: describeChange(change).label ?? "a change",
        reason: change.reason,
        previousTotal: totalLabel(change.previous_line_items),
        newTotal: totalLabel(change.line_items),
        request,
      });
    }
  } catch (error) {
    console.error("Failed to send estimate change email:", error);
  }

  return change;
}

/** Takes back a change the homeowner hasn't answered. */
export async function withdrawEstimateChange(review: ContractorReview) {
  const estimate = await getEstimateForReview(review.id);
  if (!estimate) throw new ForbiddenError(NOT_ACCEPTED_MESSAGE);

  const now = new Date().toISOString();
  const { data, error } = await createServiceClient()
    .from("estimate_changes")
    .update({ status: "withdrawn", updated_at: now, decided_at: now })
    .eq("estimate_id", estimate.id)
    .eq("status", "pending")
    .select("id")
    .maybeSingle();
  if (error) throw error;
  if (!data) {
    throw new ForbiddenError("The homeowner has already answered this change.");
  }
}

export async function decideEstimateChange({
  project,
  homeowner,
  changeId,
  decision,
  note,
  seenUpdatedAt,
  request,
}: {
  project: Project;
  homeowner: User;
  changeId: string;
  decision: "approve" | "decline";
  note: string | null;
  /** The version on the homeowner's screen. Only that one can be answered. */
  seenUpdatedAt: string;
  request?: Request;
}) {
  // A contractor who created the project must not approve their own change.
  if (!project.homeowner_id || project.homeowner_id !== homeowner.id) {
    throw new ForbiddenError("Only the homeowner can answer this change.");
  }

  const supabase = createServiceClient();
  const { data, error } = await supabase
    .from("estimate_changes")
    .select("*, contractor_invitations(*)")
    .eq("id", changeId)
    .eq("project_id", project.id)
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new NotFoundError("This change is no longer available.");
  const { contractor_invitations: invitation, ...change } =
    data as EstimateChange & {
      contractor_invitations: ContractorInvitation | null;
    };

  let answered: boolean;
  if (decision === "approve") {
    const { data: approved, error: approveError } = await supabase.rpc(
      "approve_estimate_change",
      {
        p_change_id: changeId,
        p_seen_updated_at: seenUpdatedAt,
        p_note: note,
      }
    );
    if (approveError) throw approveError;
    answered = approved === true;
  } else {
    const { data: declined, error: declineError } = await supabase
      .from("estimate_changes")
      .update({
        status: "declined",
        homeowner_note: note,
        decided_at: new Date().toISOString(),
      })
      .eq("id", changeId)
      .eq("status", "pending")
      .eq("updated_at", seenUpdatedAt)
      .select("id")
      .maybeSingle();
    if (declineError) throw declineError;
    answered = Boolean(declined);
  }

  if (!answered) {
    throw new ForbiddenError(
      "The contractor just updated or withdrew this change. Look over the latest version."
    );
  }

  if (invitation && !isShareLinkPlaceholder(invitation)) {
    try {
      await sendEstimateChangeDecidedEmail({
        to: invitation.contractor_email,
        contractorName: invitation.contractor_name,
        homeownerName: homeowner.name?.trim() || "The homeowner",
        projectTitle: project.title,
        approved: decision === "approve",
        note,
        previousTotal: totalLabel(change.previous_line_items),
        newTotal: totalLabel(change.line_items),
        reviewToken: invitation.invitation_token,
        request,
      });
    } catch (emailError) {
      console.error("Failed to send change decision email:", emailError);
    }
  }
}
