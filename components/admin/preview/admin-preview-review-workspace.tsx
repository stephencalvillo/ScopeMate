"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { ContractorIdentityGate } from "@/components/review/contractor-identity-gate";
import { ContractorReviewUnlock } from "@/components/review/contractor-review-unlock";
import { ContractorReviewWorkspace } from "@/components/review/contractor-review-workspace";
import { ContractorShareLinkOnboardingDialog } from "@/components/review/contractor-share-link-onboarding-dialog";
import { ContractorShareLinkTransitionScreen } from "@/components/review/contractor-share-link-transition-screen";
import { HomeownerContractorSharedReviewView } from "@/components/review/homeowner-contractor-shared-review-view";
import { HomeownerReviewEntryPrompt } from "@/components/review/homeowner-review-entry-prompt";
import { ReviewExpiredNotice } from "@/components/review/review-expired-notice";
import { ReviewSubmittedDialog } from "@/components/review/review-submitted-dialog";
import { PublicShell } from "@/components/layout/public-shell";
import { getPreviewSharePayload } from "@/lib/admin/fixtures";
import { PREVIEW_REVIEW_TOKEN } from "@/lib/admin/fixtures/constants";
import {
  clearShareLinkOnboardingDeferral,
  clearShareLinkReturn,
} from "@/lib/contractor/share-link-onboarding";
import { clearContractorSignupPrefill } from "@/lib/contractor/signup-prefill";

const noop = () => undefined;

/**
 * Mirrors the branches of `ContractorReviewPage` with fixtures, one per state.
 * The dialogs here save sign-up hints to localStorage when they open; the
 * cleanup effect removes them so previews never steer the admin's own sign-in.
 */
export function AdminPreviewReviewWorkspace({ stateId }: { stateId: string }) {
  const token = PREVIEW_REVIEW_TOKEN;
  const payload = getPreviewSharePayload(stateId);
  const [signupOpen, setSignupOpen] = useState(stateId === "signed-out-prompt");
  const [submittedOpen, setSubmittedOpen] = useState(
    stateId === "submitted-dialog"
  );

  useEffect(() => {
    clearShareLinkReturn();
    clearShareLinkOnboardingDeferral(token);
    clearContractorSignupPrefill();
  }, [signupOpen, submittedOpen, token]);

  let content: React.ReactNode;

  switch (stateId) {
    case "loading":
      content = (
        <div className="flex items-center gap-2 text-sm text-neutral-900">
          <Loader2 className="h-4 w-4 animate-spin" />
          Loading project review
        </div>
      );
      break;
    case "expired":
      content = <ReviewExpiredNotice />;
      break;
    case "linking":
      content = (
        <ContractorShareLinkTransitionScreen
          projectTitle={payload.project.title}
          step="claim"
        />
      );
      break;
    case "identity-gate":
      content = (
        <ContractorIdentityGate
          token={token}
          invitation={payload.invitation}
          onComplete={noop}
        />
      );
      break;
    case "homeowner-recipient":
      content = (
        <>
          <HomeownerReviewEntryPrompt token={token} variant="contractor-shared" />
          <HomeownerContractorSharedReviewView
            project={payload.project}
            photos={payload.photos}
            readiness={payload.readiness}
            contractorLabel={payload.homeowner_name}
          />
        </>
      );
      break;
    case "signed-out-prompt":
    case "signed-out-browsing":
      content = (
        <>
          <HomeownerReviewEntryPrompt token={token} />
          <ContractorReviewWorkspace
            token={token}
            payload={payload}
            onRefresh={noop}
            onReviewSubmitted={noop}
            requireAccountForEstimate
            onRequestAccount={() => setSignupOpen(true)}
          />
          <ContractorShareLinkOnboardingDialog
            open={signupOpen}
            onOpenChange={setSignupOpen}
            token={token}
            homeownerName={payload.homeowner_name}
            invitation={payload.invitation}
          />
        </>
      );
      break;
    case "unlock":
      content = (
        <>
          <div className="mb-6">
            <ContractorReviewUnlock token={token} onUnlocked={noop} />
          </div>
          <ContractorReviewWorkspace
            token={token}
            payload={payload}
            onRefresh={noop}
            onReviewSubmitted={noop}
          />
        </>
      );
      break;
    default:
      content = (
        <>
          <ContractorReviewWorkspace
            token={token}
            payload={payload}
            onRefresh={noop}
            onReviewSubmitted={() => setSubmittedOpen(true)}
          />
          <ReviewSubmittedDialog
            open={submittedOpen}
            onOpenChange={setSubmittedOpen}
            invitation={payload.invitation}
          />
        </>
      );
  }

  return (
    <PublicShell
      subtitle="Contractor review"
      logoHref="/contractors"
      learnMoreHref="/contractors"
    >
      {content}
    </PublicShell>
  );
}
