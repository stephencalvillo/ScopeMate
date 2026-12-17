import Link from "next/link";
import { ContractorNavMenu } from "@/components/contractor/contractor-nav-menu";
import { AccountMenu } from "@/components/layout/account-menu";
import { ScopeBuddyLogo } from "@/components/layout/scopemate-logo";
import { MarketingFooter } from "@/components/marketing/marketing-footer";

export function ContractorShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-[var(--background)] [--blueprint-content-width:80rem]">
      <div className="relative">
        <div className="blueprint-rails" aria-hidden />
        <header className="relative z-40 border-b border-[var(--blueprint-line)] bg-white">
          <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-[var(--page-padding-x)] md:gap-6">
            <div className="flex min-w-0 items-center gap-1 md:gap-4">
              <ContractorNavMenu />
              <Link
                href="/contractor"
                className="flex shrink-0 items-center text-neutral-900 transition-opacity hover:opacity-80"
                aria-label="ScopeBuddy contractor home"
              >
                <ScopeBuddyLogo />
              </Link>
              <span className="hidden text-sm font-bold text-neutral-900 sm:inline">
                Contractor Portal
              </span>
            </div>
            <div className="flex shrink-0 items-center gap-6">
              <Link
                href="/contractor/business"
                className="hidden text-sm font-semibold text-black underline-offset-4 decoration-1 hover:underline md:inline"
              >
                Business info
              </Link>
              <Link
                href="/contractor/rates"
                className="hidden text-sm font-semibold text-black underline-offset-4 decoration-1 hover:underline md:inline"
              >
                Saved rates
              </Link>
              <Link
                href="/contractor/billing"
                className="hidden text-sm font-semibold text-black underline-offset-4 decoration-1 hover:underline md:inline"
              >
                Billing
              </Link>
              <AccountMenu variant="contractor" />
            </div>
          </div>
        </header>

        <main className="mx-auto min-h-[calc(100vh-4rem)] max-w-7xl px-[var(--page-padding-x)] pt-8 pb-16">
          {children}
        </main>
      </div>
      <MarketingFooter />
    </div>
  );
}
