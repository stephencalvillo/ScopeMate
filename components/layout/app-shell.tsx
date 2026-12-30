import { AppFooter } from "@/components/layout/app-footer";
import { DisclaimerBanner } from "@/components/layout/disclaimer-banner";
import { Header } from "@/components/layout/header";

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    // Clip (not hidden, which would break the sticky header) so nothing can
    // stick out and make the page wider than a phone screen.
    <div className="min-h-screen overflow-x-clip bg-[var(--background)] [--blueprint-content-width:80rem]">
      <DisclaimerBanner />
      <Header />
      {/* Clipped so a page's vertical divider can run down to the footer. */}
      <div className="relative overflow-y-clip">
        <div className="blueprint-rails" aria-hidden />
        <main className="mx-auto min-h-[calc(100vh-4rem)] max-w-7xl px-[var(--page-padding-x)] pt-8 pb-16">
          {children}
        </main>
      </div>
      <AppFooter />
    </div>
  );
}
