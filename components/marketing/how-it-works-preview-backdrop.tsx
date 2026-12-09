import { cn } from "@/lib/utils";

export function HowItWorksPreviewFrame({
  children,
  fit = false,
  className,
}: {
  children: React.ReactNode;
  /** Size to the content instead of filling an absolutely sized parent. */
  fit?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "how-it-works-preview-backdrop p-4 md:p-5",
        fit ? "relative" : "absolute inset-2",
        className,
      )}
    >
      {children}
    </div>
  );
}
