import { Loader2 } from "lucide-react";

export default function AdminPanelLoading() {
  return (
    <div className="min-h-screen bg-[var(--background)]">
      <header className="border-b border-[var(--blueprint-line)] bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-[var(--page-padding-x)] py-4">
          <div>
            <p className="text-sm font-bold text-neutral-900">
              ScopeBuddy Admin
            </p>
            <h1 className="font-display text-3xl tracking-tight text-neutral-900">
              Loading…
            </h1>
          </div>
        </div>
      </header>

      <main className="mx-auto flex max-w-7xl flex-col items-center justify-center px-[var(--page-padding-x)] py-24">
        <Loader2
          className="h-8 w-8 animate-spin text-neutral-900"
          aria-hidden
        />
        <p className="mt-4 text-sm text-neutral-900">Loading admin view…</p>
      </main>
    </div>
  );
}
