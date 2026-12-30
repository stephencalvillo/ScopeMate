"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { EstimateRangeInputs } from "@/components/estimate/estimate-range-inputs";
import { MyProjectsBreadcrumb } from "@/components/layout/my-projects-breadcrumb";
import { PageBreadcrumbHeader } from "@/components/layout/page-breadcrumb-header";
import { PageSection } from "@/components/layout/page-section";
import { Button } from "@/components/ui/button";
import { ScopeCategoryLabel } from "@/components/scope/scope-category-label";
import { useSignedInFetch } from "@/lib/auth/use-signed-in-fetch";
import { formatCategoryLabel } from "@/lib/utils";
import { SCOPE_CATEGORIES, type ContractorRateItem } from "@/types";

type RateDraft = {
  category: (typeof SCOPE_CATEGORIES)[number];
  labor_cost: string;
  material_cost: string;
};

function emptyDraft(
  category: (typeof SCOPE_CATEGORIES)[number]
): RateDraft {
  return {
    category,
    labor_cost: "",
    material_cost: "",
  };
}

function draftFromRate(rate: ContractorRateItem): RateDraft {
  return {
    category: rate.category as RateDraft["category"],
    labor_cost: String(rate.labor_cost),
    material_cost: String(rate.material_cost),
  };
}

function buildInitialDrafts(rates: ContractorRateItem[]) {
  const byCategory = new Map(rates.map((rate) => [rate.category, rate]));

  return SCOPE_CATEGORIES.map((category) => {
    const existing = byCategory.get(category);
    return existing ? draftFromRate(existing) : emptyDraft(category);
  });
}

function parseDraftValue(value: string) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
}

export function ContractorRatesPage({
  ratesApiPath = "/api/contractor/rates",
  initialRates,
  initialCanSave = true,
}: {
  ratesApiPath?: string;
  /** Loaded with the page; without it this fetches its own. */
  initialRates?: ContractorRateItem[];
  initialCanSave?: boolean;
}) {
  const signedInFetch = useSignedInFetch();
  const [drafts, setDrafts] = useState<RateDraft[]>(() =>
    buildInitialDrafts(initialRates ?? [])
  );
  const [loading, setLoading] = useState(!initialRates);
  const [saving, setSaving] = useState(false);
  // Older API responses (and the admin preview) have no canSave: treat as allowed.
  const [canSave, setCanSave] = useState(initialCanSave);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadRates = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await signedInFetch(ratesApiPath);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error ?? "Could not load saved rates.");
      }

      setDrafts(buildInitialDrafts(data.rates ?? []));
      setCanSave(data.canSave !== false);
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "Could not load saved rates."
      );
    } finally {
      setLoading(false);
    }
  }, [ratesApiPath, signedInFetch]);

  const hasInitialRates = initialRates != null;

  useEffect(() => {
    if (!hasInitialRates) void loadRates();
  }, [hasInitialRates, loadRates]);

  const configuredCount = useMemo(
    () =>
      drafts.filter(
        (draft) =>
          parseDraftValue(draft.labor_cost) > 0 ||
          parseDraftValue(draft.material_cost) > 0
      ).length,
    [drafts]
  );

  async function handleSave() {
    setSaving(true);
    setMessage(null);
    setError(null);

    try {
      const rates = drafts
        .map((draft) => ({
          category: draft.category,
          label: formatCategoryLabel(draft.category),
          labor_cost: parseDraftValue(draft.labor_cost),
          material_cost: parseDraftValue(draft.material_cost),
        }))
        .filter((rate) => rate.labor_cost > 0 || rate.material_cost > 0);

      const response = await signedInFetch("/api/contractor/rates", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rates }),
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error ?? "Could not save rates.");
      }

      setDrafts(buildInitialDrafts(data.rates ?? []));
      setMessage("Saved rates updated.");
    } catch (saveError) {
      setError(
        saveError instanceof Error ? saveError.message : "Could not save rates."
      );
    } finally {
      setSaving(false);
    }
  }

  function updateDraft(
    category: RateDraft["category"],
    patch: Partial<Pick<RateDraft, "labor_cost" | "material_cost">>
  ) {
    setDrafts((current) =>
      current.map((draft) =>
        draft.category === category ? { ...draft, ...patch } : draft
      )
    );
  }

  return (
    <div className="space-y-8">
      <PageBreadcrumbHeader breadcrumb={<MyProjectsBreadcrumb href="/contractor" />}>
        <div className="space-y-2">
          <h1 className="font-display text-4xl tracking-tight text-neutral-900">
            Saved rates
          </h1>
          <p className="text-sm text-neutral-900">
            Set default price ranges by trade. Use{" "}
            <span className="font-medium text-neutral-900">Apply my rates</span>{" "}
            in a review to prefill matching categories.
          </p>
        </div>
      </PageBreadcrumbHeader>

      {canSave ? null : (
        <div className="flex flex-col gap-3 border border-black bg-[var(--accent)] p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-neutral-900">
            <span className="font-semibold">Saving rates needs Contractor Pro.</span>{" "}
            You can still see the rates you saved before.
          </p>
          <Button asChild className="shrink-0">
            <Link href="/contractor/billing">Upgrade to Pro</Link>
          </Button>
        </div>
      )}

      <PageSection
        title="Default rates by category"
        description={`${configuredCount} of ${SCOPE_CATEGORIES.length} categories configured.`}
      >
        {loading ? (
          <p className="text-sm text-neutral-900">Loading saved rates...</p>
        ) : (
          <div className="-mx-[var(--page-padding-x)] divide-y divide-[var(--blueprint-line)] border-y border-[var(--blueprint-line)]">
            {drafts.map((draft) => (
              <div
                key={draft.category}
                className="flex flex-col gap-4 px-[var(--page-padding-x)] py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <ScopeCategoryLabel
                  category={draft.category}
                  labelClassName="text-sm font-medium text-neutral-900"
                />
                <EstimateRangeInputs
                  minValue={draft.labor_cost}
                  maxValue={draft.material_cost}
                  onMinChange={(value) =>
                    updateDraft(draft.category, { labor_cost: value })
                  }
                  onMaxChange={(value) =>
                    updateDraft(draft.category, { material_cost: value })
                  }
                />
              </div>
            ))}
          </div>
        )}
      </PageSection>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          {message ? (
            <p className="text-sm text-neutral-900">{message}</p>
          ) : null}
          {error ? <p className="text-sm text-red-600">{error}</p> : null}
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
          <Button
            type="button"
            disabled={loading || saving || !canSave}
            onClick={() => void handleSave()}
          >
            {saving ? "Saving..." : "Save rates"}
          </Button>
        </div>
      </div>
    </div>
  );
}
