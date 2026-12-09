import { DisclaimerBanner } from "@/components/layout/disclaimer-banner";
import { Header } from "@/components/layout/header";
import { MarketingFooter } from "@/components/marketing/marketing-footer";

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-[var(--background)] [--blueprint-content-width:80rem]">
      <DisclaimerBanner />
      <div className="relative">
        <div className="blueprint-rails" aria-hidden />
        <Header />
        <main className="mx-auto min-h-[calc(100vh-4rem)] max-w-7xl px-[var(--page-padding-x)] pt-8 pb-16">
          {children}
        </main>
      </div>
      <MarketingFooter />
    </div>
  );
}
