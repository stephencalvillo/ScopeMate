import { PaymentPlanSummary } from "@/components/estimate/payment-plan-summary";
import { ProposalDisclaimerInfo } from "@/components/estimate/proposal-disclaimer-info";
import { ReadOnlyProposalEstimate } from "@/components/contractor/read-only-proposal-estimate";
import { SharedPhotoGallery } from "@/components/share/shared-photo-gallery";
import { ProjectReadinessSummary } from "@/components/review/project-readiness-summary";
import { ScopeSummary } from "@/components/scope/scope-summary";
import { PageBreadcrumbHeader } from "@/components/layout/page-breadcrumb-header";
import {
  PageSection,
  SectionSurface,
  dividedSectionClassName,
} from "@/components/layout/page-section";
import { Badge } from "@/components/ui/badge";
import { formatReviewDate } from "@/lib/contractor/review-display";
import {
  formatProposalRange,
  proposalRangeFromLineItems,
} from "@/lib/estimates/money";
import type { ReactNode } from "react";
import type { SharedPhoto } from "@/lib/phase2/client";
import type { ProjectReadinessSummary as ProjectReadinessSummaryData } from "@/lib/project/readiness-summary";
import { formatProjectTypeLabel, type ContractorEstimate, type ProjectWithScope } from "@/types";

type StatusBadge = {
  label: string;
  variant: "success" | "info" | "secondary";
};

type EstimateMode = "accepted" | "submitted" | "rejected" | "plain";

export function ContractorProjectHeader({
  project,
  statusBadge,
}: {
  project: ProjectWithScope;
  statusBadge?: StatusBadge | null;
}) {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="font-display text-4xl tracking-tight text-neutral-900">
          {project.title}
        </h1>
        {statusBadge ? (
          <Badge variant={statusBadge.variant}>{statusBadge.label}</Badge>
        ) : null}
      </div>
      <p className="text-sm text-neutral-900">
        {formatProjectTypeLabel(project.project_type)}
      </p>
    </div>
  );
}

export function AcceptedProjectHeader({ project }: { project: ProjectWithScope }) {
  return <ContractorProjectHeader project={project} />;
}

function ContractorProjectEstimateSection({
  estimate,
  audience,
  mode,
  statusBadge,
  embedded = false,
  submittedBy,
  footer,
  paymentPlan,
}: {
  estimate: ContractorEstimate;
  audience: "homeowner" | "contractor";
  mode: EstimateMode;
  statusBadge?: StatusBadge | null;
  embedded?: boolean;
  submittedBy?: string | null;
  footer?: ReactNode;
  /** Shown in place of the read-only plan. */
  paymentPlan?: ReactNode;
}) {
  const lineItems = estimate.line_items ?? [];
  const { minTotal, maxTotal } = proposalRangeFromLineItems(lineItems);
  const rangeLabel = formatProposalRange(minTotal, maxTotal);

  if (!rangeLabel) {
    return null;
  }

  const acceptedAtLabel = formatReviewDate(estimate.accepted_at);
  const submittedAtLabel = formatReviewDate(estimate.submitted_at);

  const detailParts =
    mode === "accepted"
      ? [
          acceptedAtLabel ? `Accepted ${acceptedAtLabel}` : null,
        ].filter(Boolean)
      : mode === "submitted"
        ? [submittedAtLabel ? `Submitted ${submittedAtLabel}` : null].filter(Boolean)
        : [];

  const submittedByLabel =
    mode === "accepted" && submittedBy ? `Submitted by ${submittedBy}` : null;
  const hasDetails = Boolean(submittedByLabel) || detailParts.length > 0;

  const surfaceClassName =
    mode === "accepted"
      ? "space-y-3 border-emerald-200 bg-emerald-50/60"
      : mode === "submitted"
        ? "space-y-3 border-blue-200 bg-blue-50/60"
        : mode === "rejected"
          ? "space-y-3 border-neutral-200 bg-neutral-50"
          : "space-y-3";

  const estimateStatusBadge =
    mode === "accepted"
      ? { label: "Estimate accepted", variant: "success" as const }
      : mode === "rejected"
        ? { label: "Rejected", variant: "secondary" as const }
        : mode === "submitted"
          ? (statusBadge ?? { label: "Review submitted", variant: "info" as const })
          : null;

  const description =
    mode === "accepted"
      ? audience === "contractor"
        ? "The homeowner accepted your estimate."
        : "You selected this contractor's estimate. Other contractors have been notified."
      : mode === "rejected"
        ? audience === "contractor"
          ? "The homeowner rejected your estimate. You can still review it here, but it is no longer active."
          : "You rejected this estimate. The contractor can see that in their portal."
        : mode === "submitted"
          ? "The homeowner can see your scope feedback, notes, and estimate."
          : null;

  const content = (
    <>
      {estimateStatusBadge ? (
        <div className="flex flex-wrap items-center gap-2">
          {mode === "accepted" ? (
            <p className="text-xs font-bold text-emerald-800">
              {estimateStatusBadge.label}
            </p>
          ) : (
            <Badge variant={estimateStatusBadge.variant}>
              {estimateStatusBadge.label}
            </Badge>
          )}
        </div>
      ) : null}
      <div className="relative flex flex-wrap items-center gap-2">
        <p className="font-display text-3xl tracking-tight text-neutral-900">
          {rangeLabel}
        </p>
        <ProposalDisclaimerInfo />
      </div>
      {/* Two lines on phones and tablets, one running line on desktop. */}
      {hasDetails || description ? (
        <div className="space-y-3 text-sm text-neutral-900 lg:space-y-0">
          {hasDetails ? (
            <p className="lg:inline">
              {submittedByLabel ? (
                <span className="font-semibold">{submittedByLabel}</span>
              ) : null}
              {submittedByLabel && detailParts.length > 0 ? " · " : null}
              {detailParts.join(" · ")}
            </p>
          ) : null}
          {hasDetails && description ? (
            <span className="hidden lg:inline" aria-hidden>
              {" · "}
            </span>
          ) : null}
          {description ? <p className="lg:inline">{description}</p> : null}
        </div>
      ) : null}
      {paymentPlan ?? <PaymentPlanSummary estimate={estimate} />}
      {footer}
    </>
  );

  if (embedded) {
    return <div className="space-y-3">{content}</div>;
  }

  return (
    <PageSection title="Project estimate">
      <SectionSurface className={surfaceClassName}>{content}</SectionSurface>
    </PageSection>
  );
}

export function AcceptedProjectEstimateSection({
  estimate,
  audience,
  embedded = false,
  submittedBy,
  footer,
}: {
  estimate: ContractorEstimate;
  audience: "homeowner" | "contractor";
  embedded?: boolean;
  /** Who sent the estimate, for pages that don't already say. */
  submittedBy?: string | null;
  footer?: ReactNode;
}) {
  return (
    <ContractorProjectEstimateSection
      estimate={estimate}
      audience={audience}
      mode="accepted"
      embedded={embedded}
      submittedBy={submittedBy}
      footer={footer}
    />
  );
}

export function ContractorProjectDetailView({
  project,
  photos,
  readiness,
  estimate,
  notes,
  audience,
  statusBadge,
  estimateMode,
  breadcrumb,
  paymentPlan,
  estimateFooter,
  afterEstimate,
}: {
  project: ProjectWithScope;
  photos: SharedPhoto[];
  readiness?: ProjectReadinessSummaryData;
  estimate?: ContractorEstimate | null;
  notes?: string | null;
  audience: "homeowner" | "contractor";
  statusBadge?: StatusBadge | null;
  estimateMode: EstimateMode;
  breadcrumb?: ReactNode;
  /** Shown in place of the read-only payment plan. */
  paymentPlan?: ReactNode;
  /** Shown at the end of the estimate card. */
  estimateFooter?: ReactNode;
  /** Shown right below the estimate card. */
  afterEstimate?: ReactNode;
}) {
  const hasProposal =
    estimate != null && (estimate.line_items?.length ?? 0) > 0;
  const showStatusInEstimateCard =
    hasProposal &&
    (estimateMode === "accepted" ||
      estimateMode === "submitted" ||
      estimateMode === "rejected");

  const projectHeader = (
    <ContractorProjectHeader
      project={project}
      statusBadge={showStatusInEstimateCard ? null : statusBadge}
    />
  );

  return (
    <div className="space-y-8">
      {breadcrumb ? (
        <PageBreadcrumbHeader breadcrumb={breadcrumb}>{projectHeader}</PageBreadcrumbHeader>
      ) : (
        projectHeader
      )}

      {hasProposal && estimate ? (
        <ContractorProjectEstimateSection
          estimate={estimate}
          audience={audience}
          mode={estimateMode}
          paymentPlan={paymentPlan}
          footer={estimateFooter}
          statusBadge={
            estimateMode === "submitted" || estimateMode === "rejected"
              ? statusBadge
              : null
          }
        />
      ) : null}

      {afterEstimate}

      {readiness ? <ProjectReadinessSummary readiness={readiness} /> : null}

      <ScopeSummary summary={project.ai_summary} />

      <SharedPhotoGallery photos={photos} />

      {hasProposal && estimate ? (
        <ReadOnlyProposalEstimate
          scopeItems={project.scope_items}
          estimate={estimate}
        />
      ) : null}

      {notes?.trim() ? (
        <PageSection title="General notes" className={dividedSectionClassName}>
          <p className="whitespace-pre-wrap text-sm text-neutral-900">
            {notes}
          </p>
        </PageSection>
      ) : null}
    </div>
  );
}

export function AcceptedProposalProjectView({
  project,
  photos,
  readiness,
  estimate,
  notes,
  audience,
  breadcrumb,
  estimateFooter,
  afterEstimate,
}: {
  project: ProjectWithScope;
  photos: SharedPhoto[];
  readiness?: ProjectReadinessSummaryData;
  estimate: ContractorEstimate;
  notes?: string | null;
  audience: "homeowner" | "contractor";
  breadcrumb?: ReactNode;
  estimateFooter?: ReactNode;
  afterEstimate?: ReactNode;
}) {
  return (
    <ContractorProjectDetailView
      project={project}
      photos={photos}
      readiness={readiness}
      estimate={estimate}
      notes={notes}
      audience={audience}
      estimateMode="accepted"
      breadcrumb={breadcrumb}
      estimateFooter={estimateFooter}
      afterEstimate={afterEstimate}
    />
  );
}
