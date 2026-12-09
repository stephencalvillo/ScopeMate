import Link from "next/link";
import { DisclaimerBanner } from "@/components/layout/disclaimer-banner";
import { ScopeBuddyLogo } from "@/components/layout/scopemate-logo";
import { MarketingFooter } from "@/components/marketing/marketing-footer";
import { Button } from "@/components/ui/button";

export function PublicShell({
  children,
  subtitle = "Shared project scope",
  logoHref,
  learnMoreHref,
}: {
  children: React.ReactNode;
  subtitle?: string;
  logoHref?: string;
  learnMoreHref?: string;
}) {
  const logo = (
    <ScopeBuddyLogo className="text-neutral-900 transition-opacity hover:opacity-80" />
  );

  return (
    <div className="min-h-screen bg-[var(--background)] [--blueprint-content-width:80rem]">
      <DisclaimerBanner />
      <div className="relative">
        <div className="blueprint-rails" aria-hidden />
        <header className="relative z-40 border-b border-[var(--blueprint-line)] bg-white">
          <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-[var(--page-padding-x)]">
            <div className="flex min-w-0 items-center gap-3">
              {logoHref ? (
                <Link href={logoHref} aria-label="ScopeBuddy for contractors">
                  {logo}
                </Link>
              ) : (
                logo
              )}
              <p className="truncate text-xs font-bold text-neutral-900">
                {subtitle}
              </p>
            </div>
            {learnMoreHref ? (
              <Button variant="outline" size="sm" className="shrink-0" asChild>
                <Link href={learnMoreHref}>Learn more</Link>
              </Button>
            ) : null}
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
