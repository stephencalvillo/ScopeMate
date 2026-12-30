import type { ReactNode } from "react";

/** Centered in the space left under the contractor home tabs. */
export function ContractorEmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex min-h-[calc(100dvh-14.5rem)] flex-col items-center justify-center text-center">
      <p className="text-base font-semibold text-neutral-900">{title}</p>
      <p className="mt-2 max-w-md text-sm text-balance text-neutral-900">
        {description}
      </p>
      {action ? <div className="mt-6">{action}</div> : null}
    </div>
  );
}
