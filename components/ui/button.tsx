import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-none border text-sm font-bold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] disabled:pointer-events-none disabled:opacity-50 active:translate-y-px",
  {
    variants: {
      variant: {
        // Primary and secondary sit flat; a hard black offset shadow appears on hover
        // and the button sinks into it when pressed.
        default:
          "border-neutral-950 bg-linear-to-b from-neutral-600 via-neutral-900 to-neutral-950 text-white shadow-none hover:from-neutral-500 hover:via-neutral-800 hover:to-neutral-900 hover:shadow-[4px_4px_0_0_#000] active:translate-x-[2px] active:translate-y-[2px] active:from-neutral-800 active:via-neutral-950 active:to-black active:shadow-[2px_2px_0_0_#000]",
        secondary:
          "border-black bg-white text-neutral-900 shadow-none hover:bg-neutral-50 hover:shadow-[4px_4px_0_0_#000] active:translate-x-[2px] active:translate-y-[2px] active:bg-neutral-100 active:shadow-[2px_2px_0_0_#000]",
        outline:
          "border-black bg-white text-neutral-900 shadow-none hover:bg-neutral-50 hover:shadow-[4px_4px_0_0_#000] active:translate-x-[2px] active:translate-y-[2px] active:bg-neutral-100 active:shadow-[2px_2px_0_0_#000]",
        ghost:
          "border-transparent bg-transparent text-neutral-700 shadow-none hover:bg-neutral-900/10 hover:text-neutral-900 active:border-transparent active:bg-neutral-900/15 active:shadow-none active:translate-y-0",
        destructive:
          "border-red-900 bg-red-600 text-white shadow-none hover:bg-red-700 hover:shadow-[4px_4px_0_0_#000] active:translate-x-[2px] active:translate-y-[2px] active:bg-red-800 active:shadow-[2px_2px_0_0_#000]",
      },
      size: {
        default: "h-11 px-5 py-2",
        sm: "h-9 px-4 text-xs",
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
