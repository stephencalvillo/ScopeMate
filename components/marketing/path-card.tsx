import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

type PathCardProps = {
  audience: "homeowners" | "contractors";
  headline: string;
  description: string;
  cta: string;
  href: string;
  /** "cell" drops the card chrome so it sits in a blueprint grid row. */
  variant?: "card" | "cell";
  className?: string;
};

export function PathCard({
  audience,
  headline,
  description,
  cta,
  href,
  variant = "card",
  className,
}: PathCardProps) {
  const body = (
    <>
      <div className="space-y-3">
        <p className="text-sm font-semibold text-[var(--blueprint-blue)]">
          {audience === "homeowners" ? "For homeowners" : "For contractors"}
        </p>
        <h3 className="font-display text-2xl tracking-tight text-neutral-900 text-balance">
          {headline}
        </h3>
        <p className="text-base leading-relaxed text-neutral-900">
          {description}
        </p>
      </div>
      <span className="mt-auto inline-flex items-center gap-2 text-sm font-semibold text-neutral-900">
        {cta}
        <ArrowRight
          className="h-4 w-4 transition-transform duration-300 ease-out group-hover:translate-x-2"
          aria-hidden
        />
      </span>
    </>
  );

  if (variant === "cell") {
    return (
      <Link
        href={href}
        className={cn(
          "group flex h-full flex-col gap-6 bg-white p-6 transition-colors duration-300 ease-out hover:bg-neutral-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--ring)] md:min-h-[22rem] md:p-10",
          className,
        )}
      >
        {body}
      </Link>
    );
  }

  return (
    <Link
      href={href}
      className={cn(
        "group block h-full rounded-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] focus-visible:ring-offset-2",
        className,
      )}
    >
      <Card
        className={cn(
          "flex h-full flex-col overflow-hidden transition-[border-color,box-shadow] duration-300 ease-out group-hover:shadow-[4px_4px_0_0_#000]",
        )}
      >
        <CardContent className="flex flex-1 flex-col gap-6 p-6 md:p-8">
          {body}
        </CardContent>
      </Card>
    </Link>
  );
}
