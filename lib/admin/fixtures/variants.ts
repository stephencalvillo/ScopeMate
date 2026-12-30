/**
 * Fixture variants for screen states (see `lib/admin/screen-states.ts`).
 * Each builder starts from the default fixtures and changes only what the
 * state needs, so the default screens stay as they were.
 */
import type { ProjectActivityItem } from "@/lib/contractor/activity";
import type { ContractorBidDetail } from "@/lib/contractor/bid-history";
import type { ContractorReviewListItem } from "@/lib/contractor/review-list-item";
import type {
  ReviewedScopeDetail,
  ReviewedScopeSummary,
} from "@/lib/contractor/reviewed-scopes";
import {
  SHARE_LINK_PLACEHOLDER_EMAIL,
  SHARE_LINK_PLACEHOLDER_NAME,
} from "@/lib/contractor/project-share";
import type { ProjectAcceptedProposalSummary } from "@/lib/estimates/proposal-decision-types";
import type {
  ContractorEstimate,
  ContractorInvitationWithReview,
  ProjectWithScope,
  ScopeSuggestionWithMeta,
} from "@/types";
import {
  previewContractorBidDetail,
  previewContractorClientProject,
  previewContractorDashboard,
  previewReviewShareLinkPayload,
} from "./contractor";
import {
  getPreviewHomeownerOwnerSuggestions,
  getPreviewHomeownerSentInvitations,
  previewHomeownerActivity,
  previewHomeownerKitchenProject,
  previewHomeownerProjectList,
  previewHomeownerReviewedScopeDetail,
  previewHomeownerReviewedScopes,
  previewHomeownerSuggestions,
} from "./homeowner";
import type { EstimateChange } from "@/lib/estimates/estimate-change";
import { STARTER_PAYMENT_PLAN } from "@/lib/estimates/payment-plan";
import { PREVIEW_TIMESTAMP } from "./constants";

/* ---------- Homeowner projects list ---------- */

export function getPreviewProjectList(stateId: string) {
  return stateId === "empty" ? [] : previewHomeownerProjectList;
}

/* ---------- Homeowner project detail ---------- */

const acceptedEstimate: ContractorEstimate = {
  ...previewContractorBidDetail.estimate!,
  status: "accepted",
};

/** A price and payment plan change waiting for the homeowner. */
function pendingEstimateChange(): EstimateChange {
  const previous = (acceptedEstimate.line_items ?? []).map((line) => ({
    scope_item_id: line.scope_item_id,
    description: line.description,
    labor_cost: line.labor_cost,
    material_cost: line.material_cost,
  }));
  return {
    id: "preview-estimate-change",
    project_id: acceptedEstimate.project_id,
    estimate_id: acceptedEstimate.id,
    invitation_id: previewHomeownerReviewedScopeDetail.invitation.id,
    status: "pending",
    reason: "We found water damage behind the wall, so that section needs new framing.",
    line_items: previous.map((line, index) =>
      index === 0
        ? {
            ...line,
            labor_cost: line.labor_cost + 2500,
            material_cost: line.material_cost + 2500,
          }
        : line
    ),
    previous_line_items: previous,
    payment_plan: STARTER_PAYMENT_PLAN,
    previous_payment_plan: acceptedEstimate.payment_plan ?? null,
    homeowner_note: null,
    created_at: PREVIEW_TIMESTAMP,
    updated_at: PREVIEW_TIMESTAMP,
    decided_at: null,
  };
}

export function getPreviewHomeownerProject(stateId: string): ProjectWithScope {
  const base = previewHomeownerKitchenProject;

  switch (stateId) {
    case "guest":
      return {
        ...base,
        homeowner_id: null,
        share_enabled: false,
        share_token: null,
        creation_completed_at: null,
        status: "scope_ready",
      };
    case "walkthrough":
      return {
        ...base,
        share_enabled: false,
        share_token: null,
        creation_completed_at: null,
        status: "scope_ready",
      };
    case "not-shared":
      return {
        ...base,
        share_enabled: false,
        share_token: null,
        status: "scope_ready",
      };
    case "no-scope":
      return {
        ...base,
        ai_summary: null,
        scope_items: [],
        share_enabled: false,
        share_token: null,
        creation_completed_at: null,
        status: "draft",
      };
    case "accepted":
    case "change-waiting":
      return { ...base, accepted_estimate_id: acceptedEstimate.id };
    default:
      return base;
  }
}

export function getPreviewAcceptedProposal(
  stateId: string
): ProjectAcceptedProposalSummary | null {
  if (stateId !== "accepted" && stateId !== "change-waiting") return null;

  return {
    estimate: acceptedEstimate,
    invitationId: previewHomeownerReviewedScopeDetail.invitation.id,
    contractorName: "Maria Santos",
    contractorCompany: "Northside Build Co.",
    rangeLabel: "$28,500–$31,200",
    acceptedAtLabel: "Jun 1, 2026",
    changes: stateId === "change-waiting" ? [pendingEstimateChange()] : [],
    contractorNotes: "Price includes haul-away. Cabinet lead time is about 6 weeks.",
    openSuggestions: previewHomeownerReviewedScopeDetail.suggestions.filter(
      (suggestion) => suggestion.status === "pending"
    ),
  };
}

/** Data the project detail tabs fetch from the preview API routes. */
export function getPreviewProjectApiData(stateId: string): {
  invitations: ContractorInvitationWithReview[];
  reviewedScopes: ReviewedScopeSummary[];
  suggestions: ScopeSuggestionWithMeta[];
  activity: ProjectActivityItem[];
} {
  if (stateId === "not-shared" || stateId === "walkthrough" || stateId === "guest" || stateId === "no-scope") {
    return { invitations: [], reviewedScopes: [], suggestions: [], activity: [] };
  }

  if (stateId === "accepted") {
    return {
      invitations: getPreviewHomeownerSentInvitations(),
      reviewedScopes: previewHomeownerReviewedScopes.map((scope) => ({
        ...scope,
        pending_suggestion_count: 0,
        estimate_status: "accepted",
        is_selected_proposal: true,
        project_has_selected_proposal: true,
      })),
      suggestions: [],
      activity: previewHomeownerActivity,
    };
  }

  return {
    invitations: getPreviewHomeownerSentInvitations(),
    reviewedScopes: previewHomeownerReviewedScopes,
    suggestions: getPreviewHomeownerOwnerSuggestions(),
    activity: previewHomeownerActivity,
  };
}

/* ---------- Homeowner reviewed scope ---------- */

function decide(
  suggestions: ScopeSuggestionWithMeta[]
): ScopeSuggestionWithMeta[] {
  return suggestions.map((suggestion, index) =>
    index === 0
      ? {
          ...suggestion,
          status: "accepted",
          resolved_at: PREVIEW_TIMESTAMP,
        }
      : {
          ...suggestion,
          status: "rejected",
          homeowner_rejection_reason: "We already have a dedicated circuit there.",
          resolved_at: PREVIEW_TIMESTAMP,
        }
  );
}

export function getPreviewReviewedScope(stateId: string): {
  scope: ReviewedScopeDetail;
  estimate: ContractorEstimate | null;
} {
  const base = previewHomeownerReviewedScopeDetail;
  const estimate = previewContractorBidDetail.estimate ?? null;

  switch (stateId) {
    case "decided":
      return {
        scope: {
          ...base,
          pending_suggestion_count: 0,
          suggestions: decide(previewHomeownerSuggestions),
        },
        estimate,
      };
    case "accepted":
      return {
        scope: {
          ...base,
          pending_suggestion_count: 0,
          suggestions: decide(previewHomeownerSuggestions),
          estimate_status: "accepted",
          is_selected_proposal: true,
          project_has_selected_proposal: true,
        },
        estimate: acceptedEstimate,
      };
    case "other-accepted":
      return {
        scope: {
          ...base,
          invitation: { ...base.invitation, status: "closed_out" },
          estimate_status: "declined",
          project_has_selected_proposal: true,
        },
        estimate: estimate ? { ...estimate, status: "declined" } : null,
      };
    case "rejected":
      return {
        scope: { ...base, estimate_status: "declined" },
        estimate: estimate ? { ...estimate, status: "declined" } : null,
      };
    case "no-estimate":
      return {
        scope: {
          ...base,
          proposal_min_total: null,
          proposal_max_total: null,
          estimate_status: null,
        },
        estimate: null,
      };
    default:
      return { scope: base, estimate };
  }
}

/* ---------- Contractor dashboard ---------- */

const inReviewItem = previewContractorDashboard.inReview[0];

const acceptedItem: ContractorReviewListItem = {
  ...inReviewItem,
  estimate_status: "accepted",
  is_selected_proposal: true,
  project_has_selected_proposal: true,
  project: { ...inReviewItem.project, accepted_estimate_id: acceptedEstimate.id },
};

const historyItems: ContractorReviewListItem[] = [
  {
    ...inReviewItem,
    invitation: { ...inReviewItem.invitation, id: "preview-history-declined" },
    project: { ...inReviewItem.project, title: "Primary bath tile" },
    estimate_status: "declined",
  },
  {
    ...inReviewItem,
    invitation: {
      ...inReviewItem.invitation,
      id: "preview-history-closed",
      status: "closed_out",
    },
    project: { ...inReviewItem.project, title: "Garage conversion" },
    project_has_selected_proposal: true,
  },
];

export function getPreviewContractorDashboard(stateId: string) {
  if (stateId === "empty") {
    return {
      clientProjects: [],
      accepted: [],
      inReview: [],
      history: [],
      initialTab: "active" as const,
    };
  }

  return {
    clientProjects: previewContractorDashboard.clientProjects,
    accepted: [acceptedItem],
    inReview: previewContractorDashboard.inReview,
    history: historyItems,
    initialTab:
      stateId === "in-review"
        ? ("in-review" as const)
        : stateId === "history"
          ? ("history" as const)
          : ("active" as const),
  };
}

/* ---------- Contractor client project ---------- */

export function getPreviewContractorProject(stateId: string): ProjectWithScope {
  if (stateId === "no-scope") {
    return {
      ...previewContractorClientProject,
      ai_summary: null,
      scope_items: [],
      status: "draft",
    };
  }
  return previewContractorClientProject;
}

/* ---------- Contractor bid detail ---------- */

export function getPreviewBidDetail(stateId: string): ContractorBidDetail {
  const base = previewContractorBidDetail;
  const estimate = base.estimate;

  switch (stateId) {
    case "accepted":
      return {
        ...base,
        item: acceptedItem,
        estimate: acceptedEstimate,
      };
    case "rejected":
      return {
        ...base,
        item: { ...base.item, estimate_status: "declined" },
        estimate: estimate ? { ...estimate, status: "declined" } : estimate,
      };
    case "not-selected":
      return {
        ...base,
        item: {
          ...base.item,
          invitation: { ...base.item.invitation, status: "closed_out" },
          project_has_selected_proposal: true,
        },
      };
    case "expired":
      return {
        ...base,
        item: {
          ...base.item,
          invitation: { ...base.item.invitation, status: "expired" },
        },
      };
    default:
      return base;
  }
}

/* ---------- Share-link review ---------- */

type SharePayload = Omit<typeof previewReviewShareLinkPayload, "estimate"> & {
  estimate: ContractorEstimate | null;
  estimate_changes?: EstimateChange[];
};

const draftEstimate: ContractorEstimate = {
  ...previewContractorBidDetail.estimate!,
  status: "draft",
  submitted_at: null,
};

function inProgress(payload: SharePayload): SharePayload {
  return {
    ...payload,
    invitation: { ...payload.invitation, status: "in_review" },
    review: { ...payload.review, status: "in_progress", submitted_at: null },
    estimate: draftEstimate,
  };
}

const placeholderInvitation = {
  ...previewReviewShareLinkPayload.invitation,
  contractor_name: SHARE_LINK_PLACEHOLDER_NAME,
  contractor_email: SHARE_LINK_PLACEHOLDER_EMAIL,
  contractor_company: null,
  contractor_user_id: null,
  accepted_at: null,
  status: "pending" as const,
};

export function getPreviewSharePayload(stateId: string): SharePayload {
  const base = previewReviewShareLinkPayload;

  switch (stateId) {
    case "default":
      return inProgress(base);
    case "signed-out-prompt":
    case "signed-out-browsing":
    case "linking":
      return {
        ...inProgress(base),
        invitation: placeholderInvitation,
        can_edit: false,
        estimate: null,
      };
    case "identity-gate":
      return {
        ...inProgress(base),
        invitation: { ...base.invitation, accepted_at: null, status: "pending" },
        can_edit: false,
        is_share_link: false,
      };
    case "unlock":
      return {
        ...inProgress(base),
        can_edit: false,
        is_share_link: false,
      };
    case "accepted":
      return { ...base, estimate: acceptedEstimate };
    case "change-waiting":
      return {
        ...base,
        estimate: acceptedEstimate,
        estimate_changes: [pendingEstimateChange()],
      };
    case "rejected":
      return {
        ...base,
        estimate: base.estimate ? { ...base.estimate, status: "declined" } : null,
      };
    case "closed":
      return {
        ...base,
        invitation: { ...base.invitation, status: "closed_out" },
      };
    case "homeowner-recipient":
      return {
        ...inProgress(base),
        project: previewContractorClientProject,
        can_edit: false,
        is_contractor_client_project: true,
        homeowner_name: "Northside Build Co.",
      };
    default:
      return base;
  }
}
