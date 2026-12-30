import type { ReactNode } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";

/** A project in the contractor's In review and History lists. */
export function ContractorProjectRow({
  href,
  title,
  meta,
  badge,
}: {
  href: string;
  title: string;
  meta: string;
  badge: ReactNode;
}) {
  return (
    <Link
      href={href}
      className="flex items-center justify-between gap-4 px-[var(--page-padding-x)] py-4 transition-colors hover:bg-neutral-50/80"
    >
      {/* On phones the badge goes under the text, which needs the width. */}
      <div className="flex min-w-0 flex-1 flex-col items-start gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
        <div className="min-w-0 space-y-1 text-sm text-neutral-900">
          <p className="font-semibold">{title}</p>
          <p>{meta}</p>
        </div>
        <div className="flex shrink-0">{badge}</div>
      </div>
      <ChevronRight className="h-4 w-4 shrink-0 text-neutral-900" aria-hidden />
    </Link>
  );
}
