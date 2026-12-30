"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, X } from "lucide-react";
import { EstimateChangeSummary } from "@/components/estimate/estimate-change-summary";
import {
  PageSection,
  SectionSurface,
} from "@/components/layout/page-section";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useSignedInFetch } from "@/lib/auth/use-signed-in-fetch";
import {
  MAX_CHANGE_NOTE_LENGTH,
  describeChange,
  type EstimateChange,
} from "@/lib/estimates/estimate-change";

/** The homeowner's answer to a change on the estimate they accepted. */
export function EstimateChangeDecision({
  projectId,
  contractorName,
  changes,
}: {
  projectId: string;
  contractorName: string;
  changes: EstimateChange[];
}) {
  const router = useRouter();
  const signedInFetch = useSignedInFetch();
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState<"approve" | "decline" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [answered, setAnswered] = useState<{
    id: string;
    message: string;
  } | null>(null);
  const pending = changes.find(
    (change) => change.status === "pending" && change.id !== answered?.id
  );

  async function answer(change: EstimateChange, decision: "approve" | "decline") {
    setBusy(decision);
    setError(null);
    try {
      const response = await signedInFetch(
        `/api/projects/${projectId}/estimate-changes/${change.id}/decision`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            decision,
            note: note.trim() || undefined,
            // The answer only counts for the version on screen.
            updated_at: change.updated_at,
          }),
        }
      );
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.error ?? "Could not save your answer.");
      }
      setNote("");
      setAnswered({
        id: change.id,
        message:
          decision === "approve"
            ? "Change approved. Your estimate is updated."
            : "Change declined. Your accepted estimate stays as it is.",
      });
    } catch (answerError) {
      setError(
        answerError instanceof Error
          ? answerError.message
          : "Could not save your answer."
      );
    } finally {
      setBusy(null);
      // After a failure this shows the contractor's latest version.
      router.refresh();
    }
  }

  if (!pending) {
    return answered || error ? (
      <div className="text-sm">
        {answered ? (
          <p
            role="status"
            className="flex items-center gap-1.5 font-semibold text-emerald-700"
          >
            <Check className="h-4 w-4 shrink-0" aria-hidden />
            {answered.message}
          </p>
        ) : (
          <p className="text-red-600">{error}</p>
        )}
      </div>
    ) : null;
  }

  return (
    <PageSection
      title={`${contractorName} proposed ${describeChange(pending).label ?? "a change"}`}
    >
      <SectionSurface className="space-y-5 border-blue-200 bg-blue-50/60">
        <p className="whitespace-pre-wrap text-sm text-neutral-900 [overflow-wrap:anywhere]">
          <span className="font-semibold">Reason:</span> {pending.reason}
        </p>
        <EstimateChangeSummary change={pending} />
        <div className="space-y-2">
          <label
            htmlFor="estimate-change-note"
            className="block text-sm font-semibold text-neutral-900"
          >
            Note to {contractorName} (optional)
          </label>
          <Textarea
            id="estimate-change-note"
            className="min-h-20"
            value={note}
            maxLength={MAX_CHANGE_NOTE_LENGTH}
            disabled={busy !== null}
            onChange={(event) => setNote(event.target.value)}
          />
        </div>
        {error ? <p className="text-sm text-red-600">{error}</p> : null}
        <div className="flex flex-col gap-3 sm:flex-row">
          <Button
            type="button"
            disabled={busy !== null}
            onClick={() => answer(pending, "approve")}
          >
            <Check className="h-4 w-4" aria-hidden />
            {busy === "approve" ? "Approving..." : "Approve change"}
          </Button>
          <Button
            type="button"
            variant="secondary"
            disabled={busy !== null}
            onClick={() => answer(pending, "decline")}
          >
            <X className="h-4 w-4" aria-hidden />
            {busy === "decline" ? "Declining..." : "Decline"}
          </Button>
        </div>
        <p className="text-sm text-neutral-900">
          The estimate you accepted stays as it is unless you approve. If you
          signed a contract, update it separately.
        </p>
      </SectionSurface>
    </PageSection>
  );
}
