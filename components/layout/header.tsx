import Link from "next/link";
import { AccountMenu } from "@/components/layout/account-menu";
import { ScopeBuddyLogo } from "@/components/layout/scopemate-logo";

export function Header() {
  return (
    <header data-sticky-header className="sticky top-0 z-40 border-b border-[var(--blueprint-line)] bg-white">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-[var(--page-padding-x)]">
        <Link
          href="/projects"
          className="text-neutral-900 transition-opacity hover:opacity-80"
          aria-label="ScopeBuddy home"
        >
          <ScopeBuddyLogo />
        </Link>
        <div className="flex items-center">
          <AccountMenu />
        </div>
      </div>
    </header>
  );
}
