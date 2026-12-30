import { DisclaimerBanner } from "@/components/layout/disclaimer-banner";
import { Header } from "@/components/layout/header";
import { MarketingFooter } from "@/components/marketing/marketing-footer";

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    // Clip (not hidden, which would break the sticky header) so nothing can
    // stick out and make the page wider than a phone screen.
    <div className="min-h-screen overflow-x-clip bg-[var(--background)] [--blueprint-content-width:80rem]">
      <DisclaimerBanner />
      <Header />
      <div className="relative">
        <div className="blueprint-rails" aria-hidden />
        <main className="mx-auto min-h-[calc(100vh-4rem)] max-w-7xl px-[var(--page-padding-x)] pt-8 pb-16">
          {children}
        </main>
      </div>
      <MarketingFooter />
    </div>
  );
}
