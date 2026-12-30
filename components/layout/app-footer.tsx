import Link from "next/link";

const FOOTER_LINKS = {
  homeowner: [
    { label: "Your projects", href: "/projects" },
    { label: "New project", href: "/projects/new" },
  ],
  contractor: [
    { label: "Your projects", href: "/contractor" },
    { label: "Saved rates", href: "/contractor/rates" },
    { label: "Billing", href: "/contractor/billing" },
  ],
} as const;

const linkClassName =
  "underline-offset-4 decoration-1 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]";

/**
 * Quiet footer for the signed-in app. Everything sits on the left, clear of
 * the floating feedback button in the bottom right corner.
 */
export function AppFooter({
  variant = "homeowner",
}: {
  variant?: keyof typeof FOOTER_LINKS;
}) {
  return (
    <footer className="relative border-t border-[var(--blueprint-line)] bg-white text-sm text-neutral-900">
      <div className="blueprint-rails" aria-hidden />
      <div className="mx-auto flex max-w-7xl flex-col gap-3 py-6 pl-[var(--page-padding-x)] pr-20 md:flex-row md:items-center md:gap-8">
        <p className="shrink-0">© {new Date().getFullYear()} ScopeBuddy</p>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2">
          {FOOTER_LINKS[variant].map((link) => (
            <Link key={link.href} href={link.href} className={linkClassName}>
              {link.label}
            </Link>
          ))}
          <a href="mailto:hello@scopebuddy.ai" className={linkClassName}>
            Contact us
          </a>
        </nav>
      </div>
    </footer>
  );
}
