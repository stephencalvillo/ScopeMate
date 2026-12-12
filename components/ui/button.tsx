import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

/** White button with a black border, shared by the secondary and outline variants. */
const SURFACE =
  "border-black bg-white text-neutral-900 shadow-none hover:bg-neutral-50 hover:shadow-[4px_4px_0_0_#000] active:translate-x-[2px] active:translate-y-[2px] active:bg-neutral-100 active:shadow-[2px_2px_0_0_#000]";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-none border text-sm font-bold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] disabled:pointer-events-none disabled:opacity-50 active:translate-y-px",
  {
    variants: {
      variant: {
        // Primary and secondary sit flat; a hard black offset shadow appears on hover
        // and the button sinks into it when pressed.
        default:
          "border-black bg-[var(--blueprint-blue)] text-white shadow-none hover:shadow-[4px_4px_0_0_#000] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[2px_2px_0_0_#000]",
        secondary: SURFACE,
        // Same look as secondary; kept as a name so existing call sites read naturally.
        outline: SURFACE,
        ghost:
          "border-transparent bg-transparent text-neutral-900 shadow-none hover:bg-neutral-900/10 hover:text-neutral-900 active:border-transparent active:bg-neutral-900/15 active:shadow-none active:translate-y-0",
        // For mock buttons inside marketing illustrations: a blue outline with blue
        // text over light blue diagonal hatching, so it reads as a drawing, not a
        // real control.
        wireframe:
          "border-[var(--blueprint-blue)] bg-white bg-[repeating-linear-gradient(-45deg,rgb(31_79_209/0.14)_0_1px,transparent_1px_7px)] text-[var(--blueprint-blue)] shadow-none",
        destructive:
          "border-red-900 bg-red-600 text-white shadow-none hover:bg-red-700 hover:shadow-[4px_4px_0_0_#000] active:translate-x-[2px] active:translate-y-[2px] active:bg-red-800 active:shadow-[2px_2px_0_0_#000]",
      },
      size: {
        default: "h-11 px-5 py-2",
        sm: "h-9 px-4",
        lg: "h-12 px-7 text-base",
        icon: "h-9 w-9 p-0",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: ButtonProps) {
  const Comp = asChild ? Slot : "button";
  return (
    <Comp
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}
