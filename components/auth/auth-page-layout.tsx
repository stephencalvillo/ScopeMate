import { GridBackground } from "@/components/marketing/grid-background";
import { MarketingShell } from "@/components/marketing/marketing-shell";

export function AuthPageLayout({ children }: { children: React.ReactNode }) {
  return (
    <MarketingShell>
      <section className="relative flex min-h-[calc(100vh-4rem)] flex-col items-center justify-center overflow-hidden px-[var(--page-padding-x)] py-16">
        <GridBackground />
        <div className="relative z-10 flex w-full max-w-md flex-col items-center">
          <div className="mb-10 text-center">
            <h1 className="font-display text-4xl tracking-tight text-neutral-900 text-balance">
              Helping homeowners and contractors start on the same page.
            </h1>
          </div>
          {children}
        </div>
      </section>
    </MarketingShell>
  );
}
