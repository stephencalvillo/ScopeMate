import {
  ClerkFailed,
  ClerkLoaded,
  ClerkLoading,
} from "@clerk/nextjs";

function AuthClerkPlaceholder({ message }: { message: string }) {
  return (
    <div className="w-full rounded-none border border-black bg-white px-6 py-10 text-center shadow-[8px_8px_0_0_#000]">
      <p className="text-sm text-neutral-900">{message}</p>
    </div>
  );
}

export function AuthClerkForm({ children }: { children: React.ReactNode }) {
  return (
    <>
      <ClerkLoading>
        <AuthClerkPlaceholder message="Loading secure sign-in…" />
      </ClerkLoading>
      <ClerkFailed>
        <AuthClerkPlaceholder message="We couldn’t load sign-in. Refresh the page or try again in a moment." />
      </ClerkFailed>
      <ClerkLoaded>{children}</ClerkLoaded>
    </>
  );
}
