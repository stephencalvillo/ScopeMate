import { cn } from "@/lib/utils";

type FollowUpAnswerButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  selected?: boolean;
};

export function FollowUpAnswerButton({
  selected = false,
  className,
  children,
  ...props
}: FollowUpAnswerButtonProps) {
  return (
    <button
      type="button"
      className={cn(
        "rounded-none border px-4 py-2 text-sm transition-colors",
        "focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-black",
        selected
          ? "border-black bg-neutral-200 font-bold text-neutral-900"
          : "border-neutral-400 bg-white text-neutral-900 hover:border-black",
        "disabled:pointer-events-none disabled:opacity-50",
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}
