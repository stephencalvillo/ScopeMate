import { redirect } from "next/navigation";
import { ContractorRatesPage } from "@/components/contractor/contractor-rates-page";
import { ensureUserRecord } from "@/lib/auth/clerk";
import { hasContractorPro } from "@/lib/billing/subscription";
import { completeContractorSetupIfReady } from "@/lib/contractor/profile";
import { listContractorRates } from "@/lib/contractor/rates";

export default async function ContractorRatesRoutePage() {
  const user = await ensureUserRecord();
  const { profile, ready } = await completeContractorSetupIfReady(user);

  if (!ready || !profile) {
    redirect("/contractor/onboarding");
  }

  const [rates, canSave] = await Promise.all([
    listContractorRates(user.id),
    hasContractorPro(user.id),
  ]);

  return <ContractorRatesPage initialRates={rates} initialCanSave={canSave} />;
}
