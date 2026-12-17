import { redirect } from "next/navigation";
import { ContractorBillingPanel } from "@/components/contractor/contractor-billing-panel";
import { MyProjectsBreadcrumb } from "@/components/layout/my-projects-breadcrumb";
import { PageBreadcrumbHeader } from "@/components/layout/page-breadcrumb-header";
import { ensureUserRecord } from "@/lib/auth/clerk";
import { isBillingEnabled, isStripeTestMode } from "@/lib/billing/stripe";
import {
  getContractorSubscription,
  isProStatus,
} from "@/lib/billing/subscription";
import { completeContractorSetupIfReady } from "@/lib/contractor/profile";

export default async function ContractorBillingPage({
  searchParams,
}: {
  searchParams: Promise<{ checkout?: string }>;
}) {
  const user = await ensureUserRecord();
  const { ready } = await completeContractorSetupIfReady(user);

  if (!ready) {
    redirect("/contractor/onboarding");
  }

  const { checkout } = await searchParams;
  const billingEnabled = isBillingEnabled();
  const subscription = billingEnabled
    ? await getContractorSubscription(user.id)
    : null;

  return (
    <div className="mx-auto max-w-lg space-y-8">
      <PageBreadcrumbHeader breadcrumb={<MyProjectsBreadcrumb href="/contractor" />}>
        <div className="space-y-2">
          <h1 className="font-display text-3xl tracking-tight text-neutral-900">
            Billing
          </h1>
          <p className="text-sm text-neutral-900">
            Contractor Pro unlocks saved rates, with more time-saving tools on
            the way.
          </p>
        </div>
      </PageBreadcrumbHeader>

      <ContractorBillingPanel
        billingEnabled={billingEnabled}
        testMode={billingEnabled && isStripeTestMode()}
        pro={!billingEnabled || isProStatus(subscription?.status)}
        status={subscription?.status ?? "none"}
        currentPeriodEnd={subscription?.current_period_end ?? null}
        cancelAtPeriodEnd={subscription?.cancel_at_period_end ?? false}
        hasCustomer={Boolean(subscription?.stripe_customer_id)}
        checkoutResult={
          checkout === "success" || checkout === "canceled" ? checkout : null
        }
      />
    </div>
  );
}
