import { Loader2 } from "lucide-react";
import { GridBackground } from "@/components/marketing/grid-background";

export function GridLoadingCard({
  title,
  helperText,
  steps,
  stepIndex = 0,
  visual,
  backdrop,
}: {
  title: string;
  helperText?: string;
  steps?: readonly string[];
  stepIndex?: number;
  /** Replaces the default spinner above the title. */
  visual?: React.ReactNode;
  /**
   * Drawn behind the text, starting at the top of the card. A gradient fades it
   * out where the text sits so the words stay readable.
   */
  backdrop?: React.ReactNode;
}) {
  return (
    <div className="relative min-h-[22rem] overflow-hidden rounded-none border border-[var(--border)] bg-[var(--background)]">
      <GridBackground />
      {backdrop ? (
        <>
          <div
            className="pointer-events-none absolute inset-x-0 top-0 flex justify-center px-8 pt-10"
            aria-hidden
          >
            {backdrop}
          </div>
          <div
            className="scope-wire-text-fade pointer-events-none absolute inset-0"
            aria-hidden
          />
        </>
      ) : null}
      <div
        className={
          backdrop
            ? "relative z-10 flex min-h-[30rem] flex-col items-center justify-end px-8 pb-14 pt-72 text-center"
            : "relative z-10 flex min-h-[22rem] flex-col items-center justify-center px-8 py-16 text-center"
        }
      >
        {backdrop ? null : visual ?? (
          <Loader2
            className="mb-6 h-10 w-10 animate-spin text-neutral-900"
            aria-hidden
          />
        )}
        <p className="font-display text-2xl tracking-tight text-balance text-neutral-900">
          {title}
        </p>
        {helperText ? (
          <p className="mt-3 max-w-md text-sm text-neutral-900">{helperText}</p>
        ) : null}
        {steps && steps.length > 0 ? (
          <div className="mt-8 flex gap-2" aria-hidden>
            {steps.map((_, index) => (
              <span
                key={index}
                className={`h-1.5 w-8 rounded-none transition-colors ${
                  index <= stepIndex ? "bg-neutral-900" : "bg-neutral-200"
                }`}
              />
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}
