"use client";

import { useMemo, useState } from "react";
import { ContractorEstimateProvider } from "@/components/estimate/contractor-estimate-context";
import { EstimateChangeEditor } from "@/components/estimate/estimate-change-editor";
import { EstimateChangeStatus } from "@/components/estimate/estimate-change-status";
import { SubmittedPaymentPlanEditor } from "@/components/estimate/submitted-payment-plan-editor";
import {
  AcceptedProposalProjectView,
  ContractorProjectDetailView,
} from "@/components/review/accepted-proposal-project-view";
import { ContractorReviewEstimateBody } from "@/components/review/contractor-review-estimate-body";
import { isShareLinkPlaceholder } from "@/lib/contractor/project-share";
import { ProjectReadinessSummary } from "@/components/review/project-readiness-summary";
import { SharedPhotoGallery } from "@/components/share/shared-photo-gallery";
import { ScopeSummary } from "@/components/scope/scope-summary";
import { MyProjectsBreadcrumb } from "@/components/layout/my-projects-breadcrumb";
import { PageBreadcrumbHeader } from "@/components/layout/page-breadcrumb-header";
import type { EstimateChange } from "@/lib/estimates/estimate-change";
import type { SharedPhoto } from "@/lib/phase2/client";
import type { ProjectReadinessSummary as ProjectReadinessSummaryData } from "@/lib/project/readiness-summary";
import {
  formatProjectTypeLabel,
  type ContractorInvitation,
  type ContractorEstimate,
  type ContractorReview,
  type ProjectWithScope,
  type ScopeSuggestion,
  type SuggestionFollowUp,
} from "@/types";

type ReviewSuggestion = ScopeSuggestion & { follow_ups?: SuggestionFollowUp[] };

type ReviewPayload = {
  invitation: ContractorInvitation;
  review: ContractorReview;
  project: ProjectWithScope;
  photos: SharedPhoto[];
  readiness: ProjectReadinessSummaryData;
  suggestions: ReviewSuggestion[];
  estimate?: ContractorEstimate | null;
  /** Changes proposed after the estimate was accepted, newest first. */
  estimate_changes?: EstimateChange[];
  can_edit: boolean;
};

export function ContractorReviewWorkspace({
  token,
  payload,
  onRefresh,
  onReviewSubmitted,
  requireAccountForEstimate = false,
  onRequestAccount,
}: {
  token: string;
  payload: ReviewPayload;
  onRefresh: () => void;
  onReviewSubmitted: () => void | Promise<void>;
  requireAccountForEstimate?: boolean;
  onRequestAccount?: () => void;
}) {
  const { invitation, review, project, photos, readiness, estimate = null } = payload;
  const [suggestions, setSuggestions] = useState(payload.suggestions);
  const [notes, setNotes] = useState(review.notes ?? "");
  const [error, setError] = useState<string | null>(null);

  const [editingChange, setEditingChange] = useState(false);
  const [changeMessage, setChangeMessage] = useState<string | null>(null);

  const reviewSubmitted = review.status === "submitted";
  const editable =
    payload.can_edit && !reviewSubmitted && !requireAccountForEstimate;
  const proposalAccepted = estimate?.status === "accepted";
  const estimateRejected =
    estimate?.status === "declined" && invitation.status !== "closed_out";
  const projectClosed =
    invitation.status === "closed_out" ||
    (estimate?.status === "declined" && !estimateRejected);

  const draftAddSuggestions = useMemo(
    () =>
      suggestions.filter(
        (entry) =>
          entry.suggestion_type === "add" && entry.status === "draft"
      ),
    [suggestions]
  );

  const breadcrumb = requireAccountForEstimate ? null : (
    <MyProjectsBreadcrumb href="/contractor" />
  );

  if (proposalAccepted && estimate) {
    const changes = payload.estimate_changes ?? [];
    const pendingChange =
      changes.find((change) => change.status === "pending") ?? null;
    // Without a homeowner on the project nobody could approve a change.
    const canPropose = payload.can_edit && Boolean(project.homeowner_id);

    return (
      <AcceptedProposalProjectView
        breadcrumb={breadcrumb}
        project={project}
        photos={photos}
        readiness={readiness}
        estimate={estimate}
        notes={notes}
        audience="contractor"
        estimateFooter={
          canPropose && !editingChange ? (
            <EstimateChangeStatus
              token={token}
              changes={changes}
              message={changeMessage}
              onEdit={() => {
                setChangeMessage(null);
                setEditingChange(true);
              }}
              onWithdrawn={() => {
                setChangeMessage("Change withdrawn.");
                onRefresh();
              }}
            />
          ) : null
        }
        afterEstimate={
          canPropose && editingChange ? (
            <EstimateChangeEditor
              token={token}
              scopeItems={project.scope_items}
              estimate={estimate}
              pending={pendingChange}
              onCancel={() => setEditingChange(false)}
              onSaved={() => {
                setEditingChange(false);
                setChangeMessage("Change sent to the homeowner.");
                onRefresh();
              }}
            />
          ) : null
        }
      />
    );
  }

  if (reviewSubmitted) {
    return (
      <ContractorProjectDetailView
        breadcrumb={breadcrumb}
        project={project}
        photos={photos}
        readiness={readiness}
        estimate={estimate}
        notes={notes}
        audience="contractor"
        statusBadge={
          estimateRejected
            ? { label: "Rejected", variant: "secondary" }
            : projectClosed
              ? { label: "Project closed", variant: "secondary" }
              : { label: "Review submitted", variant: "info" }
        }
        paymentPlan={
          payload.can_edit && !projectClosed && estimate?.status === "submitted" ? (
            <SubmittedPaymentPlanEditor
              token={token}
              estimate={estimate}
              onSaved={onRefresh}
            />
          ) : undefined
        }
        estimateMode={
          estimateRejected ? "rejected" : projectClosed ? "plain" : "submitted"
        }
      />
    );
  }

  return (
    <div className="space-y-8">
      <PageBreadcrumbHeader breadcrumb={breadcrumb}>
        <div className="space-y-3">
          <p className="text-sm text-neutral-900">
            {requireAccountForEstimate && isShareLinkPlaceholder(invitation)
              ? "Shared project review"
              : `Reviewing as ${invitation.contractor_name}${
                  invitation.contractor_company
                    ? ` · ${invitation.contractor_company}`
                    : ""
                }`}
          </p>
          <h1 className="font-display text-3xl tracking-tight text-balance text-neutral-900 sm:text-4xl">
            {project.title}
          </h1>
          <p className="text-sm text-neutral-900">
            {formatProjectTypeLabel(project.project_type)}
          </p>
        </div>
      </PageBreadcrumbHeader>

      <ProjectReadinessSummary readiness={readiness} />

      <ScopeSummary summary={project.ai_summary} />

      <SharedPhotoGallery photos={photos} />

      <ContractorEstimateProvider
        token={token}
        scopeItems={project.scope_items}
        editable={editable}
        reviewSubmitted={reviewSubmitted}
        initialEstimate={estimate}
        draftAddSuggestions={draftAddSuggestions}
        autoLoad={!requireAccountForEstimate}
      >
        <ContractorReviewEstimateBody
          token={token}
          items={project.scope_items}
          suggestions={suggestions}
          editable={editable}
          notes={notes}
          onNotesChange={setNotes}
          onSuggestionsChange={setSuggestions}
          onRefresh={onRefresh}
          onError={setError}
          onReviewSubmitted={onReviewSubmitted}
          requireAccountForEstimate={requireAccountForEstimate}
          onRequestAccount={onRequestAccount}
        />
      </ContractorEstimateProvider>

      {error ? <p className="text-sm text-red-600">{error}</p> : null}
    </div>
  );
}
