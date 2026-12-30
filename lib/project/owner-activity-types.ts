import type { ReviewedScopeSummary } from "@/lib/contractor/reviewed-scopes";
import type {
  ContractorInvitationWithReview,
  ScopeSuggestionWithMeta,
} from "@/types";

export type OwnerActivityData = {
  invitations: ContractorInvitationWithReview[];
  suggestions: ScopeSuggestionWithMeta[];
  reviewedScopes: ReviewedScopeSummary[];
};
