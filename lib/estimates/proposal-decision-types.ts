import type { ContractorEstimate, ScopeSuggestionWithMeta } from "@/types";

export type ProjectAcceptedProposalSummary = {
  estimate: ContractorEstimate;
  invitationId: string;
  contractorName: string;
  contractorCompany: string | null;
  rangeLabel: string;
  acceptedAtLabel: string | null;
  contractorNotes: string | null;
  /** This contractor's suggestions the homeowner hasn't settled yet. */
  openSuggestions: ScopeSuggestionWithMeta[];
};
