import { UserButton } from "@clerk/nextjs";
import Link from "next/link";
import {
  BreadcrumbLink,
  BreadcrumbNav,
} from "@/components/layout/breadcrumb-link";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type AdminBreadcrumb = { href: string; label: string };

/**
 * Header and page frame for every admin page. Pages below the dashboard pass
 * `back` to get the same arrow link the project pages use.
 */
export function AdminPanelChrome({
  title,
  subtitle,
  back,
  meta,
  contentLayout = "contained",
  children,
}: {
  title: string;
  subtitle?: string;
  back?: AdminBreadcrumb;
  /** Small text shown before the header buttons, e.g. the admin's email. */
  meta?: string | null;
  contentLayout?: "contained" | "canvas";
  children: React.ReactNode;
}) {
  const isCanvas = contentLayout === "canvas";

  return (
    <div
      className={
        isCanvas
          ? "flex h-dvh flex-col overflow-hidden bg-[var(--background)]"
          : "min-h-screen bg-[var(--background)]"
      }
    >
      <header className="shrink-0 border-b border-[var(--blueprint-line)] bg-white">
        <div
          className={cn(
            "flex w-full items-start justify-between gap-4 px-[var(--page-padding-x)] py-4",
            !isCanvas && "mx-auto max-w-7xl"
          )}
        >
          <div className="min-w-0 space-y-3">
            {back ? (
              <BreadcrumbNav>
                <BreadcrumbLink href={back.href}>{back.label}</BreadcrumbLink>
              </BreadcrumbNav>
            ) : (
              <p className="text-sm font-bold text-neutral-900">ScopeBuddy Admin</p>
            )}
            <div className="space-y-1">
              <h1 className="font-display text-3xl tracking-tight text-neutral-900">
                {title}
              </h1>
              {subtitle ? (
                <p className="max-w-2xl text-sm text-neutral-900">{subtitle}</p>
              ) : null}
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-3">
            {meta ? (
              <p className="hidden text-sm text-neutral-900 md:block">{meta}</p>
            ) : null}
            <Button asChild variant="outline" size="sm">
              <Link href="/">View site</Link>
            </Button>
            <UserButton />
          </div>
        </div>
      </header>

      <main
        className={
          isCanvas
            ? "min-h-0 flex-1"
            : "mx-auto max-w-7xl px-[var(--page-padding-x)] py-8"
        }
      >
        {children}
      </main>
    </div>
  );
}

/** Clickable card used for admin links (same hover as project cards). */
export const adminLinkCardClassName =
  "group block h-full border border-black bg-white transition-shadow hover:shadow-[4px_4px_0_0_#000] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 focus-visible:ring-offset-2";

/** Toggle chips in the admin canvas (same look as follow-up answer chips). */
export function adminChipClassName(selected: boolean) {
  return cn(
    "rounded-none border px-3 py-1.5 text-sm text-neutral-900 transition-colors",
    "focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-black",
    selected
      ? "border-black bg-neutral-200 font-bold"
      : "border-neutral-400 bg-white hover:border-black"
  );
}

/** Flow and screen map nodes: black-bordered cards that lift on hover. */
export function adminNodeClassName(selected: boolean) {
  return cn(
    "relative z-10 flex h-full w-full flex-col rounded-none border border-black px-3.5 py-3 text-left transition-shadow",
    "hover:shadow-[4px_4px_0_0_#000]",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 focus-visible:ring-offset-2",
    selected ? "bg-neutral-200 shadow-[4px_4px_0_0_#000]" : "bg-white"
  );
}
