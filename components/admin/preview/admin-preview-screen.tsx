import Link from "next/link";
import { Suspense } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { ContractorShell } from "@/components/contractor/contractor-shell";
import { ContractorPortfolio } from "@/components/contractor/contractor-portfolio";
import { ContractorBidDetailView } from "@/components/contractor/contractor-bid-detail-view";
import { ContractorBillingPanel } from "@/components/contractor/contractor-billing-panel";
import { ContractorRatesPage } from "@/components/contractor/contractor-rates-page";
import { ContractorOnboardingForm } from "@/components/contractor/contractor-onboarding-form";
import { ContractorBusinessInfoForm } from "@/components/contractor/contractor-business-info-form";
import { ContractorUsualPaymentPlanForm } from "@/components/contractor/contractor-usual-payment-plan-form";
import { ContractorClientProjectForm } from "@/components/marketing/contractor-client-project-form";
import { HomeownerDescribeForm } from "@/components/marketing/homeowner-describe-form";
import { MyProjectsBreadcrumb } from "@/components/layout/my-projects-breadcrumb";
import { PageBreadcrumbHeader } from "@/components/layout/page-breadcrumb-header";
import { ProjectList } from "@/components/project/project-list";
import { ProjectDetailView } from "@/components/project/project-detail-view";
import { ReviewedScopeDetail } from "@/components/review/reviewed-scope-detail";
import { AdminPreviewProjectSetup } from "@/components/admin/preview/admin-preview-project-setup";
import { AdminPreviewReviewWorkspace } from "@/components/admin/preview/admin-preview-review-workspace";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import {
  getPreviewAcceptedProposal,
  getPreviewBidDetail,
  getPreviewContractorDashboard,
  getPreviewContractorProject,
  getPreviewHomeownerProject,
  getPreviewProjectList,
  getPreviewReviewedScope,
  previewContractorProfile,
  previewHomeownerKitchenProject,
  previewHomeownerFollowUpQuestions,
  previewHomeownerReviewScopeItems,
} from "@/lib/admin/fixtures";
import { getProjectPreviewContext } from "@/lib/admin/preview-context";
import type { ScreenCatalogEntry } from "@/lib/admin/screen-catalog";
import { DEFAULT_STATE_ID } from "@/lib/admin/screen-states";
import { marketingCopy } from "@/lib/marketing/copy";
import { cn } from "@/lib/utils";

export function AdminPreviewScreen({
  screen,
  stateId = DEFAULT_STATE_ID,
}: {
  screen: ScreenCatalogEntry;
  stateId?: string;
}) {
  switch (screen.id) {
    case "homeowner-projects-list":
      return (
        <AppShell>
          <HomeownerProjectsListPreview stateId={stateId} />
        </AppShell>
      );
    case "homeowner-projects-new":
      return (
        <AppShell>
          <HomeownerNewProjectPreview />
        </AppShell>
      );
    case "homeowner-project-detail": {
      const project = getPreviewHomeownerProject(stateId);
      return (
        <AppShell>
          <Suspense fallback={<PreviewLoading />}>
            <ProjectDetailView
              project={project}
              autoGenerate={false}
              isGuestProject={project.homeowner_id === null}
              acceptedProposal={getPreviewAcceptedProposal(stateId)}
              previewContext={getProjectPreviewContext(screen.id, stateId)}
            />
          </Suspense>
        </AppShell>
      );
    }
    case "homeowner-project-setup":
      return (
        <AppShell>
          <AdminPreviewProjectSetup stateId={stateId} />
        </AppShell>
      );
    case "homeowner-project-review": {
      const { scope, estimate } = getPreviewReviewedScope(stateId);
      const project =
        stateId === "accepted"
          ? getPreviewHomeownerProject("accepted")
          : previewHomeownerKitchenProject;
      return (
        <AppShell>
          <ReviewedScopeDetail
            projectId={project.id}
            project={project}
            scope={scope}
            suggestions={scope.suggestions}
            currentSummary={project.ai_summary}
            currentScopeItems={previewHomeownerReviewScopeItems}
            followUpQuestions={previewHomeownerFollowUpQuestions}
            estimate={estimate}
          />
        </AppShell>
      );
    }
    case "contractor-dashboard": {
      const dashboard = getPreviewContractorDashboard(stateId);
      return (
        <ContractorShell>
          <ContractorPortfolio
            key={stateId}
            clientProjects={dashboard.clientProjects}
            accepted={dashboard.accepted}
            inReview={dashboard.inReview}
            history={dashboard.history}
            initialTab={dashboard.initialTab}
          />
        </ContractorShell>
      );
    }
    case "contractor-projects-new":
      return (
        <ContractorShell>
          <ContractorNewProjectPreview />
        </ContractorShell>
      );
    case "contractor-project-detail":
      return (
        <ContractorShell>
          <Suspense fallback={<PreviewLoading />}>
            <ProjectDetailView
              project={getPreviewContractorProject(stateId)}
              autoGenerate={false}
              isGuestProject
              projectsBreadcrumbHref="/contractor"
              previewContext={getProjectPreviewContext(screen.id, stateId)}
              actionPreviewListHref="/adminpanel/preview/contractor-dashboard"
            />
          </Suspense>
        </ContractorShell>
      );
    case "contractor-bid-detail":
      return (
        <ContractorShell>
          <ContractorBidDetailView bid={getPreviewBidDetail(stateId)} />
        </ContractorShell>
      );
    case "contractor-business":
      return (
        <ContractorShell>
          <ContractorBusinessPreview />
        </ContractorShell>
      );
    case "contractor-rates":
      return (
        <ContractorShell>
          <ContractorRatesPage ratesApiPath="/api/admin/preview/contractor/rates" />
        </ContractorShell>
      );
    case "contractor-billing":
      return (
        <ContractorShell>
          <ContractorBillingPreview stateId={stateId} />
        </ContractorShell>
      );
    case "contractor-onboarding":
      return <ContractorOnboardingPreview blank={stateId === "blank"} />;
    case "contractor-complete-setup":
      return (
        <ContractorShell>
          <AdminPreviewContractorCompleteSetup failed={stateId === "error"} />
        </ContractorShell>
      );
    case "contractor-review-share-link":
      return <AdminPreviewReviewWorkspace stateId={stateId} />;
    default:
      return null;
  }
}

function PreviewLoading() {
  return (
    <div className="py-12 text-sm text-neutral-900">Loading preview…</div>
  );
}

function HomeownerProjectsListPreview({ stateId }: { stateId: string }) {
  const projects = getPreviewProjectList(stateId);
  const hasProjects = projects.length > 0;

  return (
    <div className="space-y-10">
      <div className="flex flex-wrap items-start justify-between gap-6">
        <div
          className={cn(
            "space-y-3",
            hasProjects ? "w-full md:max-w-2xl" : "max-w-2xl"
          )}
        >
          <h1 className="font-display text-4xl tracking-tight text-neutral-900 text-balance">
            Your projects
          </h1>
          <p className="text-base text-neutral-900">
            Describe what you want in plain language. ScopeBuddy turns it into a
            clear scope you can share with contractors.
          </p>
        </div>
        {hasProjects ? (
          <Button asChild size="lg" className="hidden md:inline-flex">
            <Link href="/projects/new">New project</Link>
          </Button>
        ) : null}
      </div>
      <ProjectList projects={projects} />
    </div>
  );
}

function HomeownerNewProjectPreview() {
  const { homeowner } = marketingCopy.signup;

  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <PageBreadcrumbHeader breadcrumb={<MyProjectsBreadcrumb href="/projects" />}>
        <div className="space-y-2">
          <h1 className="font-display text-3xl tracking-tight text-neutral-900 text-balance sm:text-4xl">
            {homeowner.title}
          </h1>
          <p className="text-sm text-neutral-900 sm:text-base">
            {homeowner.subtitle}
          </p>
        </div>
      </PageBreadcrumbHeader>
      <HomeownerDescribeForm mode="dashboard" />
    </div>
  );
}

function ContractorNewProjectPreview() {
  const { getStartedContractor } = marketingCopy.signup;

  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <PageBreadcrumbHeader breadcrumb={<MyProjectsBreadcrumb href="/contractor" />}>
        <div className="space-y-2">
          <h1 className="font-display text-3xl tracking-tight text-balance text-neutral-900 sm:text-4xl">
            {getStartedContractor.title}
          </h1>
          <p className="text-sm text-neutral-900 sm:text-base">
            {getStartedContractor.subtitle}
          </p>
        </div>
      </PageBreadcrumbHeader>
      <Card>
        <CardContent className="p-6 md:p-8">
          <ContractorClientProjectForm mode="portal" />
        </CardContent>
      </Card>
    </div>
  );
}

function ContractorBusinessPreview() {
  const profile = previewContractorProfile;

  return (
    <div className="mx-auto max-w-lg space-y-8">
      <PageBreadcrumbHeader breadcrumb={<MyProjectsBreadcrumb href="/contractor" />}>
        <div className="space-y-2">
          <h1 className="font-display text-3xl tracking-tight text-neutral-900">
            Business info
          </h1>
          <p className="text-sm text-neutral-900">
            Update how your business appears to homeowners and keep your service
            area current for future project matching.
          </p>
        </div>
      </PageBreadcrumbHeader>
      <Card>
        <CardContent className="p-6 md:p-8">
          <ContractorBusinessInfoForm
            defaultCompanyName={profile.company_name}
            defaultContactName={profile.contact_name}
            defaultServiceArea={profile.service_area ?? ""}
          />
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-6 md:p-8">
          <ContractorUsualPaymentPlanForm
            defaultPlan={profile.payment_plan ?? []}
          />
        </CardContent>
      </Card>
    </div>
  );
}

/** Fixed so the preview renders the same every time. */
const PREVIEW_PERIOD_END = "2027-01-15T12:00:00.000Z";

function ContractorBillingPreview({ stateId }: { stateId: string }) {
  const states = {
    default: { status: "none", pro: false, hasCustomer: false },
    pro: { status: "active", pro: true, hasCustomer: true },
    ending: { status: "active", pro: true, hasCustomer: true },
    "past-due": { status: "past_due", pro: true, hasCustomer: true },
    off: { status: "none", pro: true, hasCustomer: false },
  } as const;
  const state = states[stateId as keyof typeof states] ?? states.default;
  const billingEnabled = stateId !== "off";

  return (
    <div className="mx-auto max-w-lg space-y-8">
      <div className="space-y-2">
        <h1 className="font-display text-3xl tracking-tight text-neutral-900">
          Billing
        </h1>
        <p className="text-sm text-neutral-900">
          Contractor Pro unlocks saved rates, with more time-saving tools on
          the way.
        </p>
      </div>
      <ContractorBillingPanel
        preview
        billingEnabled={billingEnabled}
        testMode={billingEnabled}
        pro={state.pro}
        status={state.status}
        currentPeriodEnd={state.pro && billingEnabled ? PREVIEW_PERIOD_END : null}
        cancelAtPeriodEnd={stateId === "ending"}
        hasCustomer={state.hasCustomer}
        checkoutResult={null}
      />
    </div>
  );
}

function ContractorOnboardingPreview({ blank }: { blank: boolean }) {
  const profile = blank
    ? { company_name: "", contact_name: "", service_area: "" }
    : previewContractorProfile;

  return (
    <div className="min-h-screen bg-[var(--background)] px-[var(--page-padding-x)] py-12">
      <div className="mx-auto max-w-lg space-y-8">
        <div className="space-y-2 text-center">
          <h1 className="font-display text-3xl tracking-tight text-balance text-neutral-900 sm:text-4xl">
            Set up your contractor profile
          </h1>
          <p className="text-sm text-neutral-900">
            Confirm your business details so ScopeBuddy can link your past and
            future project reviews.
          </p>
        </div>
        <Card>
          <CardContent className="p-6 md:p-8">
            <ContractorOnboardingForm
              defaultCompanyName={profile.company_name}
              defaultContactName={profile.contact_name}
              defaultServiceArea={profile.service_area ?? ""}
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function AdminPreviewContractorCompleteSetup({ failed }: { failed: boolean }) {
  if (failed) {
    return (
      <div className="mx-auto max-w-md space-y-3 text-center">
        <p className="text-sm text-red-600">Could not finish contractor setup.</p>
        <button
          type="button"
          className="text-sm font-medium text-neutral-900 underline"
        >
          Continue to profile setup
        </button>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center gap-2 py-16 text-sm text-neutral-900">
      <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
      Setting up your contractor account
    </div>
  );
}
