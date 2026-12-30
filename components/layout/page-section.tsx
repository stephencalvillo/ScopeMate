import { cn } from "@/lib/utils";

/**
 * Separates a page section with a line that reaches the edges of the content
 * area, instead of putting it in a box. Hidden when the section has nothing to
 * show, so no stray line is left behind.
 */
export const dividedSectionClassName =
  "-mx-[var(--page-padding-x)] border-t border-[var(--blueprint-line)] px-[var(--page-padding-x)] pt-6 empty:hidden md:pt-8";

export function PageSection({
  title,
  description,
  action,
  children,
  className,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("space-y-4", className)}>
      <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
        <div className="min-w-0 flex-1 space-y-1">
          <h2 className="font-display text-lg text-neutral-900">{title}</h2>
          {description ? (
            <p className="text-base text-neutral-900">{description}</p>
          ) : null}
        </div>
        {action ? (
          <div className="flex max-w-full shrink-0 items-center overflow-x-auto sm:justify-end">
            {action}
          </div>
        ) : null}
      </div>
      {children}
    </section>
  );
}

export function SectionSurface({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "rounded-none border border-[var(--border)] bg-white p-[var(--surface-padding)]",
        className
      )}
    >
      {children}
    </div>
  );
}
