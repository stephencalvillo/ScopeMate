import type { EstimateChange } from "@/lib/estimates/estimate-change";
import type { ContractorEstimate, ScopeSuggestionWithMeta } from "@/types";

export type ProjectAcceptedProposalSummary = {
  estimate: ContractorEstimate;
  invitationId: string;
  contractorName: string;
  contractorCompany: string | null;
  rangeLabel: string;
  acceptedAtLabel: string | null;
  contractorNotes: string | null;
  /** Price or payment plan changes, newest first. */
  changes: EstimateChange[];
  /** This contractor's suggestions the homeowner hasn't settled yet. */
  openSuggestions: ScopeSuggestionWithMeta[];
};
