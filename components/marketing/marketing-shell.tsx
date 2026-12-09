import Link from "next/link";
import { ScopeBuddyLogo } from "@/components/layout/scopemate-logo";
import { CTAButton } from "@/components/marketing/cta-button";
import { HeaderGetStarted } from "@/components/marketing/header-get-started";
import { MarketingFooter } from "@/components/marketing/marketing-footer";

export function MarketingShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-[var(--background)]">
      <div className="relative">
        <div className="blueprint-rails" aria-hidden />
        <header className="sticky top-0 z-40 border-b border-[var(--blueprint-line)] bg-white/90 backdrop-blur-sm">
          <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-[var(--page-padding-x)]">
            <div className="flex items-center gap-6">
              <Link
                href="/"
                className="text-neutral-900 transition-opacity hover:opacity-80"
                aria-label="ScopeBuddy home"
              >
                <ScopeBuddyLogo />
              </Link>

              <nav className="hidden items-center gap-6 md:flex">
                <Link
                  href="/homeowners"
                  className="text-sm font-semibold text-black underline-offset-4 decoration-1 hover:underline"
                >
                  Homeowners
                </Link>
                <Link
                  href="/contractors"
                  className="text-sm font-semibold text-black underline-offset-4 decoration-1 hover:underline"
                >
                  Contractors
                </Link>
              </nav>
            </div>

            <div className="flex items-center gap-2">
              <CTAButton href="/sign-in" variant="secondary" size="sm">
                Sign In
              </CTAButton>
              <HeaderGetStarted />
            </div>
          </div>
        </header>

        <main className="blueprint-main">{children}</main>
      </div>

      <MarketingFooter />
    </div>
  );
}
