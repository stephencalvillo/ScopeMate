"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@clerk/nextjs";
import { ServiceAreaCombobox } from "@/components/contractor/service-area-combobox";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { isKnownServiceArea, normalizeServiceArea } from "@/lib/location/service-areas";
import { useSignedInFetch } from "@/lib/auth/use-signed-in-fetch";
import { completeContractorSignup } from "@/lib/contractor/complete-signup";
import {
  clearContractorSignupPrefill,
  readContractorSignupPrefill,
} from "@/lib/contractor/signup-prefill";
import {
  clearContractorProjectReturn,
  readContractorProjectReturn,
} from "@/lib/contractor/contractor-project-onboarding";
import { parseContractorProjectReturnPath } from "@/lib/project/project-detail-path";
import {
  clearShareLinkReturn,
} from "@/lib/contractor/share-link-onboarding";

export function ContractorOnboardingForm({
  defaultCompanyName = "",
  defaultContactName = "",
  defaultServiceArea = "",
}: {
  defaultCompanyName?: string;
  defaultContactName?: string;
  defaultServiceArea?: string;
}) {
  const router = useRouter();
  const { getToken } = useAuth();
  const signedInFetch = useSignedInFetch();
  const [companyName, setCompanyName] = useState(defaultCompanyName);
  const [contactName, setContactName] = useState(defaultContactName);
  const [serviceArea, setServiceArea] = useState(defaultServiceArea);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const prefill = readContractorSignupPrefill();
    if (!prefill) return;

    setCompanyName((current) => current || prefill.companyName || "");
    setContactName((current) => current || prefill.contactName || "");
    setServiceArea((current) => current || prefill.serviceArea || "");
  }, []);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError(null);

    const canonicalServiceArea = normalizeServiceArea(serviceArea);
    if (!canonicalServiceArea) {
      setError("Choose your service area from the list.");
      setLoading(false);
      return;
    }

    try {
      await completeContractorSignup(
        {
          company_name: companyName,
          contact_name: contactName,
          service_area: canonicalServiceArea,
          complete_onboarding: true,
        },
        getToken
      );
      clearContractorSignupPrefill();
      clearShareLinkReturn();

      const projectReturn = parseContractorProjectReturnPath(
        readContractorProjectReturn()
      );
      if (projectReturn) {
        await signedInFetch(`/api/projects/${projectReturn.projectId}/claim`, {
          method: "POST",
        });
        clearContractorProjectReturn();
        router.push(projectReturn.href);
        router.refresh();
        return;
      }

      router.push("/contractor");
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Could not finish setup."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="company_name">Company name</Label>
        <Input
          id="company_name"
          value={companyName}
          onChange={(event) => setCompanyName(event.target.value)}
          placeholder="Your company"
          required
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="contact_name">Your name</Label>
        <Input
          id="contact_name"
          value={contactName}
          onChange={(event) => setContactName(event.target.value)}
          placeholder="How homeowners should address you"
          required
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="service_area">Service area</Label>
        <ServiceAreaCombobox
          id="service_area"
          value={serviceArea}
          onChange={setServiceArea}
          required
        />
      </div>

      {error ? <p className="text-sm text-red-600">{error}</p> : null}

      <Button
        type="submit"
        className="w-full"
        disabled={
          loading ||
          !companyName.trim() ||
          !contactName.trim() ||
          !isKnownServiceArea(serviceArea)
        }
      >
        {loading ? "Saving..." : "Continue to dashboard"}
      </Button>
    </form>
  );
}
