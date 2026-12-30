import Link from "next/link";

/** For people who already have an account, under a create-account form. */
export function AccountSignInPrompt({ href }: { href: string }) {
  return (
    <p className="text-center text-sm text-neutral-900">
      Already have an account?{" "}
      <Link
        href={href}
        className="font-semibold underline decoration-1 underline-offset-4"
      >
        Sign in
      </Link>
    </p>
  );
}
