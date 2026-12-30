"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useSignedInFetch } from "@/lib/auth/use-signed-in-fetch";

const PRO_FEATURES = [
  "Saved rates by trade, applied to any estimate in one click",
  "Duplicate a past estimate into a new one (coming soon)",
  "Send contracts from accepted estimates (coming soon)",
] as const;

const CONFIRM_POLL_MS = 2000;
const CONFIRM_POLL_LIMIT = 8;

function formatDate(value: string | null) {
  if (!value) return null;
  return new Date(value).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

export function ContractorBillingPanel({
  billingEnabled,
  testMode,
  pro,
  status,
  currentPeriodEnd,
  cancelAtPeriodEnd,
  hasCustomer,
  checkoutResult,
  preview = false,
}: {
  billingEnabled: boolean;
  testMode: boolean;
  pro: boolean;
  status: string;
  currentPeriodEnd: string | null;
  cancelAtPeriodEnd: boolean;
  hasCustomer: boolean;
  checkoutResult: "success" | "canceled" | null;
  /** Admin screen preview: buttons do nothing instead of opening Stripe. */
  preview?: boolean;
}) {
  const router = useRouter();
  const signedInFetch = useSignedInFetch();
  const [pending, setPending] = useState<"checkout" | "portal" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [polls, setPolls] = useState(0);

  // Stripe confirms the subscription by webhook a moment after checkout, so
  // refresh a few times until it lands.
  const confirming = checkoutResult === "success" && !pro && billingEnabled;
  useEffect(() => {
    if (!confirming || polls >= CONFIRM_POLL_LIMIT) return;
    const id = window.setTimeout(() => {
      setPolls((count) => count + 1);
      router.refresh();
    }, CONFIRM_POLL_MS);
    return () => window.clearTimeout(id);
  }, [confirming, polls, router]);

  async function go(kind: "checkout" | "portal") {
    if (preview) return;
    setPending(kind);
    setError(null);
    try {
      const response = await signedInFetch(`/api/contractor/billing/${kind}`, {
        method: "POST",
      });
      const data = await response.json();
      if (!response.ok || !data.url) {
        throw new Error(data.error ?? "Could not open billing.");
      }
      window.location.assign(data.url);
    } catch (goError) {
      setError(
        goError instanceof Error ? goError.message : "Could not open billing."
      );
      setPending(null);
    }
  }

  if (!billingEnabled) {
    return (
      <Card>
        <CardContent className="space-y-2 p-6 md:p-8">
          <p className="font-semibold text-neutral-900">
            Billing isn&apos;t set up yet
          </p>
          <p className="text-sm text-neutral-900">
            Every contractor has Pro features for now. Nothing is locked.
          </p>
        </CardContent>
      </Card>
    );
  }

  const periodEnd = formatDate(currentPeriodEnd);

  return (
    <div className="space-y-4">
      {testMode ? (
        <p className="border border-[var(--blueprint-blue)] bg-[var(--accent)] px-4 py-3 text-sm text-neutral-900">
          <span className="font-semibold">Test mode.</span> No real charges.
          Pay with card 4242 4242 4242 4242, any future date and any CVC.
        </p>
      ) : null}

      {checkoutResult === "canceled" ? (
        <p className="text-sm text-neutral-900">
          Checkout was canceled. You haven&apos;t been charged.
        </p>
      ) : null}

      <Card>
        <CardContent className="space-y-5 p-6 md:p-8">
          <div className="space-y-1">
            <p className="font-display text-2xl tracking-tight text-neutral-900">
              Contractor Pro
            </p>
            <p className="text-sm text-neutral-900">
              {pro
                ? status === "past_due"
                  ? "Your last payment failed. Update your card to keep Pro."
                  : cancelAtPeriodEnd && periodEnd
                    ? `Active until ${periodEnd}. It won't renew.`
                    : periodEnd
                      ? `Active. Renews ${periodEnd}.`
                      : "Active."
                : confirming
                  ? polls >= CONFIRM_POLL_LIMIT
                    ? "Payment received. Your plan is still being confirmed, so check back in a minute."
                    : "Confirming your payment…"
                  : "You're on the free plan."}
            </p>
          </div>

          <ul className="space-y-2">
            {PRO_FEATURES.map((feature) => (
              <li key={feature} className="flex gap-2 text-sm text-neutral-900">
                <Check
                  className="mt-0.5 h-4 w-4 shrink-0 text-[var(--blueprint-blue)]"
                  aria-hidden
                />
                {feature}
              </li>
            ))}
          </ul>

          <div className="flex flex-col gap-2 sm:flex-row">
            {pro ? (
              <Button
                type="button"
                disabled={pending !== null}
                onClick={() => void go("portal")}
              >
                {pending === "portal" ? "Opening..." : "Manage billing"}
              </Button>
            ) : (
              <>
                <Button
                  type="button"
                  disabled={pending !== null || confirming}
                  onClick={() => void go("checkout")}
                >
                  {pending === "checkout" ? "Opening..." : "Upgrade to Pro"}
                </Button>
                {hasCustomer ? (
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={pending !== null}
                    onClick={() => void go("portal")}
                  >
                    {pending === "portal" ? "Opening..." : "Past invoices"}
                  </Button>
                ) : null}
              </>
            )}
          </div>

          {error ? <p className="text-sm text-red-600">{error}</p> : null}
        </CardContent>
      </Card>
    </div>
  );
}
