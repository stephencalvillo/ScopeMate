import { Loader2 } from "lucide-react";
import { ScopeBuddyLogo } from "@/components/layout/scopemate-logo";

export function ProjectSetupLoadingCard({
  title,
  description,
  loading = true,
}: {
  title: string;
  description: string;
  /** Off for errors, so a stopped page does not look like it is working. */
  loading?: boolean;
}) {
  return (
    <div className="mx-auto flex min-h-[50vh] max-w-md flex-col items-center justify-center px-4 py-16 text-center">
      <ScopeBuddyLogo className="mb-8 h-7 text-neutral-900" />
      <div className="flex w-full flex-col items-center gap-4 rounded-none border border-[var(--border)] bg-white px-6 py-10 shadow-none">
        {loading ? (
          <Loader2 className="h-8 w-8 animate-spin text-neutral-900" aria-hidden />
        ) : null}
        <div className="space-y-2">
          <p className="font-display text-xl tracking-tight text-neutral-900">
            {title}
          </p>
          <p className="text-sm text-neutral-900">{description}</p>
        </div>
      </div>
    </div>
  );
}
