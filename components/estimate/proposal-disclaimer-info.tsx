import { InfoTip } from "@/components/ui/info-tip";
import { PROPOSAL_DISCLAIMER } from "@/lib/estimates/money";

export function ProposalDisclaimerInfo() {
  return <InfoTip text={PROPOSAL_DISCLAIMER} />;
}
