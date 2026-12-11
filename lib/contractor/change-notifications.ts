import { after } from "next/server";
import { resolveClerkUserId } from "@/lib/auth/clerk";
import { isShareLinkPlaceholder } from "@/lib/contractor/project-share";
import { createServiceClient } from "@/lib/db/supabase";
import {
  sendScopeUpdatedEmail,
  sendSuggestionDecisionsEmail,
  type SuggestionDecisionForEmail,
} from "@/lib/email/send-contractor-emails";
import type { ContractorInvitation, ScopeSuggestion } from "@/types";

/**
 * Emails to contractors about what the homeowner did with their work.
 *
 * - Suggestion decisions go out once per round: when the homeowner has no
 *   undecided suggestions left from that contractor, one email lists every
 *   decision made since the last one.
 * - Scope changes go out at most once every SCOPE_EMAIL_GAP_HOURS per
 *   contractor, so a burst of edits sends one email.
 *
 * Both are best effort: a failure is logged and never blocks the homeowner.
 */

const SCOPE_EMAIL_GAP_HOURS = 6;

/** Contractors who have opened or reviewed the project and are still active on it. */
const ACTIVE_STATUSES = ["in_review", "submitted"];

type Homeowner = { id: string; name: string | null; email: string };

function homeownerLabel(homeowner: Homeowner) {
  return homeowner.name?.trim() || "The homeowner";
}

function suggestionText(suggestion: ScopeSuggestion) {
  const text = suggestion.suggested_text?.trim() || suggestion.contractor_note?.trim() || "";
  const prefix =
    suggestion.suggestion_type === "remove"
      ? "Remove: "
      : suggestion.suggestion_type === "note"
        ? "Note: "
        : "";
  const category = suggestion.category ? ` (${suggestion.category})` : "";
  return `${prefix}${text || "Suggestion"}${category}`;
}

async function notifyInvitationIfRoundDone(
  invitationId: string,
  project: { id: string; title: string },
  homeowner: Homeowner,
  request?: Request
) {
  const supabase = createServiceClient();

  const { count: openCount, error: openError } = await supabase
    .from("scope_suggestions")
    .select("id", { count: "exact", head: true })
    .eq("invitation_id", invitationId)
    .in("status", ["pending", "follow_up_requested"]);
  if (openError) throw openError;
  if ((openCount ?? 0) > 0) return;

  const { data: invitationRow, error: inviteError } = await supabase
    .from("contractor_invitations")
    .select("*")
    .eq("id", invitationId)
    .maybeSingle();
  if (inviteError) throw inviteError;
  if (!invitationRow) return;
  const invitation = invitationRow as ContractorInvitation & {
    suggestions_notified_at: string | null;
  };
  if (invitation.status === "revoked" || invitation.status === "expired") return;
  // Share-link visitors who never gave an email have a placeholder address.
  if (isShareLinkPlaceholder(invitation)) return;

  let decidedQuery = supabase
    .from("scope_suggestions")
    .select("*")
    .eq("invitation_id", invitationId)
    .in("status", ["accepted", "rejected"])
    .order("resolved_at", { ascending: true });
  if (invitation.suggestions_notified_at) {
    decidedQuery = decidedQuery.gt("resolved_at", invitation.suggestions_notified_at);
  }
  const { data: decided, error: decidedError } = await decidedQuery;
  if (decidedError) throw decidedError;
  if (!decided || decided.length === 0) return;

  // Claim this round so two last decisions arriving together send one email.
  let claim = supabase
    .from("contractor_invitations")
    .update({ suggestions_notified_at: new Date().toISOString() })
    .eq("id", invitationId);
  claim = invitation.suggestions_notified_at
    ? claim.eq("suggestions_notified_at", invitation.suggestions_notified_at)
    : claim.is("suggestions_notified_at", null);
  const { data: claimed, error: claimError } = await claim.select("id");
  if (claimError) throw claimError;
  if (!claimed || claimed.length === 0) return;

  const decisions: SuggestionDecisionForEmail[] = (decided as ScopeSuggestion[]).map(
    (suggestion) => ({
      accepted: suggestion.status === "accepted",
      text: suggestionText(suggestion),
      reason:
        suggestion.status === "rejected" ? suggestion.homeowner_rejection_reason : null,
    })
  );

  try {
    await sendSuggestionDecisionsEmail({
      to: invitation.contractor_email,
      contractorName: invitation.contractor_name,
      homeownerName: homeownerLabel(homeowner),
      projectTitle: project.title,
      reviewToken: invitation.invitation_token,
      decisions,
      request,
    });
  } catch (error) {
    // Release the claim so these decisions go out with the next round.
    await supabase
      .from("contractor_invitations")
      .update({ suggestions_notified_at: invitation.suggestions_notified_at })
      .eq("id", invitationId);
    throw error;
  }
}

/** Call after the homeowner accepts or declines suggestions. */
export async function notifySuggestionDecisions({
  invitationIds,
  project,
  homeowner,
  request,
}: {
  invitationIds: string[];
  project: { id: string; title: string };
  homeowner: Homeowner;
  request?: Request;
}) {
  for (const invitationId of new Set(invitationIds)) {
    try {
      await notifyInvitationIfRoundDone(invitationId, project, homeowner, request);
    } catch (error) {
      console.error(
        "Could not email suggestion decisions:",
        error instanceof Error ? error.message : error
      );
    }
  }
}

/**
 * Runs notifyScopeChanged after the response is sent, for a request made by
 * whoever is signed in (or a guest).
 */
export async function scheduleScopeChangeEmails(
  request: Request,
  project: { id: string; title: string; homeowner_id: string | null }
) {
  const editorUserId = await resolveClerkUserId(request).catch(() => null);
  after(() => notifyScopeChanged({ project, editorUserId, request }));
}

/** Call after the scope changes. `editorUserId` is never emailed about their own edit. */
export async function notifyScopeChanged({
  project,
  editorUserId,
  excludeInvitationIds = [],
  request,
}: {
  project: { id: string; title: string; homeowner_id: string | null };
  editorUserId: string | null;
  /** Contractors already told about this change another way. */
  excludeInvitationIds?: string[];
  request?: Request;
}) {
  try {
    const supabase = createServiceClient();
    const { data: invitations, error } = await supabase
      .from("contractor_invitations")
      .select("*")
      .eq("project_id", project.id)
      .in("status", ACTIVE_STATUSES)
      .gt("expires_at", new Date().toISOString());
    if (error) throw error;
    const recipients = ((invitations ?? []) as ContractorInvitation[]).filter(
      (invitation) =>
        !excludeInvitationIds.includes(invitation.id) &&
        !isShareLinkPlaceholder(invitation) &&
        (!editorUserId || invitation.contractor_user_id !== editorUserId)
    );
    if (recipients.length === 0) return;

    let homeowner: Homeowner = { id: "", name: null, email: "" };
    if (project.homeowner_id) {
      const { data: user } = await supabase
        .from("users")
        .select("id, name, email")
        .eq("id", project.homeowner_id)
        .maybeSingle();
      if (user) homeowner = user as Homeowner;
    }

    const cutoff = new Date(Date.now() - SCOPE_EMAIL_GAP_HOURS * 60 * 60 * 1000).toISOString();
    for (const invitation of recipients) {
      try {
        // Claim the slot first, so parallel edits send one email.
        const { data: claimed, error: claimError } = await supabase
          .from("contractor_invitations")
          .update({ scope_change_notified_at: new Date().toISOString() })
          .eq("id", invitation.id)
          .or(`scope_change_notified_at.is.null,scope_change_notified_at.lt.${cutoff}`)
          .select("id");
        if (claimError) throw claimError;
        if (!claimed || claimed.length === 0) continue;

        try {
          await sendScopeUpdatedEmail({
            to: invitation.contractor_email,
            contractorName: invitation.contractor_name,
            homeownerName: homeownerLabel(homeowner),
            projectTitle: project.title,
            reviewToken: invitation.invitation_token,
            hasSubmitted: invitation.status === "submitted",
            request,
          });
        } catch (error) {
          // Release the slot so the next change tries again.
          const previous = (invitation as { scope_change_notified_at?: string | null })
            .scope_change_notified_at;
          await supabase
            .from("contractor_invitations")
            .update({ scope_change_notified_at: previous ?? null })
            .eq("id", invitation.id);
          throw error;
        }
      } catch (error) {
        console.error(
          "Could not email scope change:",
          error instanceof Error ? error.message : error
        );
      }
    }
  } catch (error) {
    console.error(
      "Could not email scope change:",
      error instanceof Error ? error.message : error
    );
  }
}
