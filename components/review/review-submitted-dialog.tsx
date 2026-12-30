"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@clerk/nextjs";
import { ScopeBuddyLogo } from "@/components/layout/scopemate-logo";
import { AccountSignInPrompt } from "@/components/review/account-sign-in-prompt";
import { ContractorAccountCreateForm } from "@/components/review/contractor-account-create-form";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { persistContractorSignupPrefill } from "@/lib/contractor/signup-prefill";
import { SHARE_LINK_PLACEHOLDER_EMAIL } from "@/lib/contractor/project-share";
import type { ContractorInvitation } from "@/types";

function reviewSignupPrefill(invitation: ContractorInvitation) {
  const needsEmail = invitation.contractor_email === SHARE_LINK_PLACEHOLDER_EMAIL;

  return {
    email: needsEmail ? "" : invitation.contractor_email,
    contactName: invitation.contractor_name,
    companyName: invitation.contractor_company ?? "",
  };
}

export function ReviewSubmittedDialog({
  open,
  onOpenChange,
  invitation,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  invitation: ContractorInvitation;
}) {
  const { isSignedIn } = useAuth();
  const [codeSentTo, setCodeSentTo] = useState<string | null>(null);
  const prefill = reviewSignupPrefill(invitation);
  const needsEmail = invitation.contractor_email === SHARE_LINK_PLACEHOLDER_EMAIL;
  const signInHref = `/sign-in?redirect_url=${encodeURIComponent("/contractor/complete-setup")}`;

  useEffect(() => {
    if (!open) {
      setCodeSentTo(null);
      return;
    }

    persistContractorSignupPrefill({
      email: prefill.email,
      contactName: prefill.contactName,
      companyName: prefill.companyName,
    });
  }, [open, prefill.companyName, prefill.contactName, prefill.email]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <div className="mb-4 flex justify-center">
          <ScopeBuddyLogo className="h-7 text-neutral-900" />
        </div>

        {isSignedIn ? (
          <>
            <DialogHeader className="text-center">
              <DialogTitle className="font-display text-xl font-normal tracking-tight text-balance">
                Review submitted
              </DialogTitle>
            </DialogHeader>
            <p className="text-sm text-neutral-900">
              The homeowner can now see your scope feedback, notes, and estimate
              range. Add a contractor profile to this account to track this review
              and switch between homeowner and contractor views anytime.
            </p>
            <Button type="button" className="w-full" asChild>
              <Link href="/contractor/complete-setup">Go to your reviews</Link>
            </Button>
            <Button
              type="button"
              variant="ghost"
              className="w-full"
              onClick={() => onOpenChange(false)}
            >
              Done
            </Button>
          </>
        ) : (
          <>
            <DialogHeader className="mb-6 text-center">
              <DialogTitle className="font-display text-xl font-normal tracking-tight text-balance">
                {codeSentTo ? "Check your email" : "Review submitted"}
              </DialogTitle>
              <DialogDescription className="text-balance break-words text-neutral-900">
                {codeSentTo
                  ? `Enter the code we sent to ${codeSentTo}.`
                  : "Create an account to keep track of it and your other estimates."}
              </DialogDescription>
            </DialogHeader>

            <ContractorAccountCreateForm
              prefill={prefill}
              emailEditable={needsEmail}
              onComplete={() => onOpenChange(false)}
              onCodeSent={setCodeSentTo}
            />

            {codeSentTo ? null : (
              <div className="mt-6 space-y-2 text-center">
                <AccountSignInPrompt href={signInHref} />
                <Button
                  type="button"
                  variant="ghost"
                  className="w-full"
                  onClick={() => onOpenChange(false)}
                >
                  Continue without account
                </Button>
              </div>
            )}
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
