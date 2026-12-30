import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { AcceptedProjectEstimateSection } from "@/components/review/accepted-proposal-project-view";
import type { ProjectAcceptedProposalSummary } from "@/lib/estimates/proposal-decision-types";

/** The estimate page's accepted card, plus who sent it and a link to it. */
export function AcceptedProposalSummary({
  projectId,
  summary,
  showLink,
}: {
  projectId: string;
  summary: ProjectAcceptedProposalSummary;
  /** Off where the page itself already shows the whole estimate. */
  showLink: boolean;
}) {
  return (
    <AcceptedProjectEstimateSection
      estimate={summary.estimate}
      audience="homeowner"
      submittedBy={summary.contractorCompany?.trim() || summary.contractorName}
      footer={
        showLink ? (
          <Link
            href={`/projects/${projectId}/reviews/${summary.invitationId}`}
            className="inline-flex items-center gap-1 text-sm font-medium text-neutral-900 hover:underline"
          >
            View estimate
            <ChevronRight className="h-4 w-4" aria-hidden />
          </Link>
        ) : null
      }
    />
  );
}
