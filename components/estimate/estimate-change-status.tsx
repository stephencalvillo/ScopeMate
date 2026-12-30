"use client";

import { useState } from "react";
import { useAuth } from "@clerk/nextjs";
import { Check } from "lucide-react";
import { EstimateChangeSummary } from "@/components/estimate/estimate-change-summary";
import { Button } from "@/components/ui/button";
import { formatReviewDate } from "@/lib/contractor/review-display";
import {
  describeChange,
  type EstimateChange,
} from "@/lib/estimates/estimate-change";
import { reviewAuthenticatedFetch } from "@/lib/review/authenticated-review-fetch-client";

/**
 * In the contractor's accepted card: the change waiting for an answer, past
 * answers, and the button that starts a new change.
 */
export function EstimateChangeStatus({
  token,
  changes,
  message,
  onEdit,
  onWithdrawn,
}: {
  token: string;
  changes: EstimateChange[];
  message: string | null;
  onEdit: () => void;
  onWithdrawn: () => void;
}) {
  const { getToken } = useAuth();
  const [withdrawing, setWithdrawing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pending = changes.find((change) => change.status === "pending");
  const answered = changes.filter((change) => change.status !== "pending");

  async function withdraw() {
    setWithdrawing(true);
    setError(null);
    try {
      const response = await reviewAuthenticatedFetch(
        getToken,
        token,
        "/estimate/change",
        { method: "DELETE" }
      );
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.error ?? "Could not withdraw this change.");
      }
      onWithdrawn();
    } catch (withdrawError) {
      setError(
        withdrawError instanceof Error
          ? withdrawError.message
          : "Could not withdraw this change."
      );
    } finally {
      setWithdrawing(false);
    }
  }

  return (
    <div className="space-y-4 pt-1">
      {message ? (
        <p
          role="status"
          className="flex items-center gap-1.5 text-sm font-semibold text-emerald-700"
        >
          <Check className="h-4 w-4 shrink-0" aria-hidden />
          {message}
        </p>
      ) : null}

      {pending ? (
        <div className="space-y-4 border border-[var(--blueprint-line)] bg-white p-4 sm:p-5">
          <div className="space-y-1 text-sm text-neutral-900">
            <h3 className="font-semibold">Waiting for the homeowner</h3>
            <p>
              You proposed {describeChange(pending).label ?? "a change"} on{" "}
              {formatReviewDate(pending.created_at)}. The accepted estimate
              stays as it is until they approve.
            </p>
            <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">
              <span className="font-semibold">Reason:</span> {pending.reason}
            </p>
          </div>
          <EstimateChangeSummary change={pending} />
          {error ? <p className="text-sm text-red-600">{error}</p> : null}
          <div className="flex flex-wrap gap-3">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={withdrawing}
              onClick={onEdit}
            >
              Edit change
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={withdrawing}
              onClick={withdraw}
            >
              {withdrawing ? "Withdrawing..." : "Withdraw"}
            </Button>
          </div>
        </div>
      ) : (
        <Button type="button" variant="secondary" size="sm" onClick={onEdit}>
          Propose a change
        </Button>
      )}

      {answered.length > 0 ? (
        <div className="space-y-2 text-sm text-neutral-900">
          <h3 className="font-semibold">Past changes</h3>
          <ul className="space-y-2">
            {answered.map((change) => (
              <li key={change.id} className="[overflow-wrap:anywhere]">
                {change.status === "approved" ? "Approved" : "Declined"}{" "}
                {formatReviewDate(change.decided_at)}: {change.reason}
                {change.homeowner_note
                  ? ` Homeowner's note: ${change.homeowner_note}`
                  : ""}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
