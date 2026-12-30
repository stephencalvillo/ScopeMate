"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useAuth } from "@clerk/nextjs";
import { useSignedInFetch } from "@/lib/auth/use-signed-in-fetch";
import { reviewAuthenticatedFetch } from "@/lib/review/authenticated-review-fetch-client";
import {
  appendDraftAddEstimateEntries,
  buildDraftEntries,
  buildPricingModeMap,
  inferGlobalPricingMode,
  sectionEstimateKey,
  sectionEstimateDescription,
  serializeDraftEntries,
  type CategoryPricingMode,
  type DraftEstimateEntry,
  type EstimatePriceInputMode,
} from "@/lib/estimates/inline-estimate";
import { applySavedRatesToEntries } from "@/lib/contractor/apply-rates";
import {
  formatCurrency,
  estimateRangeBounds,
  lineItemTotal,
  roundMoney,
  sumLineItems,
} from "@/lib/estimates/money";
import { paymentPlanProblem, type PaymentPlan } from "@/lib/estimates/payment-plan";
import type { ContractorEstimate, EstimateLineItem, ScopeItem, ScopeSuggestion } from "@/types";

type ContractorEstimateContextValue = {
  loading: boolean;
  canEdit: boolean;
  submitted: boolean;
  reviewSubmitted: boolean;
  showEstimate: boolean;
  entries: DraftEstimateEntry[];
  pricingMode: CategoryPricingMode;
  priceInputMode: EstimatePriceInputMode;
  computedMinTotal: number;
  computedMaxTotal: number;
  computedTotal: number;
  generating: boolean;
  saving: boolean;
  submitting: boolean;
  dirty: boolean;
  message: string | null;
  error: string | null;
  getEntryForScopeItem: (scopeItemId: string) => DraftEstimateEntry | undefined;
  getEntryForAddSuggestion: (
    suggestionId: string
  ) => DraftEstimateEntry | undefined;
  getSectionEntry: (category: string) => DraftEstimateEntry | undefined;
  updateScopeItemEstimate: (
    scopeItemId: string,
    patch: { labor_cost?: string; material_cost?: string }
  ) => void;
  updateAddSuggestionEstimate: (
    suggestionId: string,
    patch: { labor_cost?: string; material_cost?: string }
  ) => void;
  updateSectionEstimate: (
    category: string,
    patch: { labor_cost?: string; material_cost?: string }
  ) => void;
  setPricingMode: (mode: CategoryPricingMode) => void;
  setPriceInputMode: (mode: EstimatePriceInputMode) => void;
  generateDraft: () => Promise<void>;
  saveDraft: () => Promise<void>;
  submitProposal: () => Promise<void>;
  persistDraftForReview: () => Promise<void>;
  hasPricing: boolean;
  /** null until the contractor or their usual plan sets one. */
  paymentPlan: PaymentPlan | null;
  setPaymentPlan: (plan: PaymentPlan) => void;
  usualPaymentPlan: PaymentPlan | null;
  /** Only contractors with a profile have somewhere to keep a usual plan. */
  canSaveUsualPlan: boolean;
  markUsualPaymentPlan: (plan: PaymentPlan) => void;
};

const ContractorEstimateContext =
  createContext<ContractorEstimateContextValue | null>(null);

function draftTotal(entries: DraftEstimateEntry[]) {
  return sumLineItems(
    entries.map((entry) => ({
      total: lineItemTotal(
        roundMoney(Number(entry.labor_cost) || 0),
        roundMoney(Number(entry.material_cost) || 0)
      ),
    }))
  );
}

function inferPriceInputMode(
  lineItems: Array<{ labor_cost: number; material_cost: number }>
): EstimatePriceInputMode {
  const priced = lineItems.filter(
    (item) => Number(item.labor_cost) > 0 || Number(item.material_cost) > 0
  );

  if (priced.length === 0) return "range";

  return priced.every(
    (item) => Number(item.labor_cost) === Number(item.material_cost)
  )
    ? "flat"
    : "range";
}

function flattenEntriesToFlatCost(entries: DraftEstimateEntry[]) {
  return entries.map((entry) => {
    const { high } = estimateRangeBounds(
      Number(entry.labor_cost) || 0,
      Number(entry.material_cost) || 0
    );
    const value = String(high);
    return { ...entry, labor_cost: value, material_cost: value };
  });
}

async function fetchSavedContractorRates(
  signedInFetch: ReturnType<typeof useSignedInFetch>
) {
  const response = await signedInFetch("/api/contractor/rates");
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error ?? "Could not load saved rates.");
  }

  return (data.rates ?? []) as Array<{
    category: string;
    labor_cost: number;
    material_cost: number;
  }>;
}

function applyRatesToDraftEntries(
  entries: DraftEstimateEntry[],
  pricingMode: CategoryPricingMode,
  signedInFetch: ReturnType<typeof useSignedInFetch>
) {
  return fetchSavedContractorRates(signedInFetch)
    .then((rates) => {
      if (rates.length === 0) {
        return { entries, applied: false };
      }

      return {
        entries: applySavedRatesToEntries({ entries, rates, pricingMode }),
        applied: true,
      };
    })
    .catch(() => ({ entries, applied: false }));
}

function activeEntries(
  entries: DraftEstimateEntry[],
  pricingMode: CategoryPricingMode
) {
  return entries.filter((entry) =>
    entry.isSection ? pricingMode === "section" : pricingMode === "item"
  );
}

function draftMinTotal(entries: DraftEstimateEntry[]) {
  return roundMoney(
    entries.reduce((sum, entry) => {
      const { low } = estimateRangeBounds(
        Number(entry.labor_cost) || 0,
        Number(entry.material_cost) || 0
      );
      return sum + low;
    }, 0)
  );
}

function draftMaxTotal(entries: DraftEstimateEntry[]) {
  return roundMoney(
    entries.reduce((sum, entry) => {
      const { high } = estimateRangeBounds(
        Number(entry.labor_cost) || 0,
        Number(entry.material_cost) || 0
      );
      return sum + high;
    }, 0)
  );
}

export function ContractorEstimateProvider({
  token,
  scopeItems,
  editable,
  reviewSubmitted = false,
  initialEstimate,
  draftAddSuggestions = [],
  autoLoad = true,
  children,
}: {
  token: string;
  scopeItems: ScopeItem[];
  editable: boolean;
  reviewSubmitted?: boolean;
  initialEstimate: ContractorEstimate | null;
  draftAddSuggestions?: ScopeSuggestion[];
  autoLoad?: boolean;
  children: ReactNode;
}) {
  const { getToken } = useAuth();
  const signedInFetch = useSignedInFetch();
  const [estimate, setEstimate] = useState<ContractorEstimate | null>(
    initialEstimate
  );
  const initialPricingMode = inferGlobalPricingMode(
    scopeItems,
    initialEstimate?.line_items ?? []
  );
  const [pricingMode, setPricingModeState] = useState<CategoryPricingMode>(
    initialPricingMode
  );
  const [priceInputMode, setPriceInputModeState] =
    useState<EstimatePriceInputMode>(() =>
      inferPriceInputMode(initialEstimate?.line_items ?? [])
    );
  const priceInputModeRef = useRef(priceInputMode);
  priceInputModeRef.current = priceInputMode;
  const priceInputModeChosen = useRef(false);
  const [entries, setEntries] = useState<DraftEstimateEntry[]>(() =>
    buildDraftEntries({
      scopeItems,
      lineItems: initialEstimate?.line_items ?? [],
      pricingModeByCategory: buildPricingModeMap(
        scopeItems,
        initialEstimate?.line_items ?? [],
        initialPricingMode
      ),
    })
  );
  const [loading, setLoading] = useState(autoLoad && !initialEstimate);
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const autoGenerateAttempted = useRef(false);
  const seenInitialEstimate = useRef(initialEstimate);
  const [paymentPlan, setPaymentPlanState] = useState<PaymentPlan | null>(
    initialEstimate?.payment_plan ?? null
  );
  const [usualPaymentPlan, setUsualPaymentPlan] = useState<PaymentPlan | null>(
    null
  );
  const [canSaveUsualPlan, setCanSaveUsualPlan] = useState(false);
  const usualPlanRequested = useRef(false);

  function mergeDraftAddEntries(
    baseEntries: DraftEstimateEntry[],
    lineItems: EstimateLineItem[],
    mode: CategoryPricingMode,
    preserved: DraftEstimateEntry[]
  ) {
    return appendDraftAddEstimateEntries({
      entries: baseEntries,
      draftAddSuggestions,
      lineItems,
      pricingMode: mode,
      preservedEntries: preserved,
    });
  }

  const submitted = estimate?.status === "submitted";
  const proposalLocked =
    estimate?.status === "accepted" || estimate?.status === "declined";
  const canEdit = editable && !submitted && !proposalLocked;
  const showEstimate =
    !loading && (canEdit || submitted || reviewSubmitted || proposalLocked);

  const applyEstimateToState = useCallback(
    (
      nextEstimate: ContractorEstimate | null,
      options?: { preserveDraftAdds?: DraftEstimateEntry[] }
    ) => {
      const nextPricingMode = inferGlobalPricingMode(
        scopeItems,
        nextEstimate?.line_items ?? []
      );

      setEstimate(nextEstimate);
      if (nextEstimate?.payment_plan) {
        setPaymentPlanState(nextEstimate.payment_plan);
      }
      setPricingModeState(nextPricingMode);
      if (!priceInputModeChosen.current) {
        setPriceInputModeState(
          inferPriceInputMode(nextEstimate?.line_items ?? [])
        );
      }
      setEntries((current) =>
        mergeDraftAddEntries(
          buildDraftEntries({
            scopeItems,
            lineItems: nextEstimate?.line_items ?? [],
            pricingModeByCategory: buildPricingModeMap(
              scopeItems,
              nextEstimate?.line_items ?? [],
              nextPricingMode
            ),
          }),
          nextEstimate?.line_items ?? [],
          nextPricingMode,
          options?.preserveDraftAdds ?? current
        )
      );
      setDirty(false);
    },
    [scopeItems]
  );

  const loadEstimate = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await reviewAuthenticatedFetch(getToken, token, "/estimate");
      const data = await response.json();

      if (!response.ok) {
        setError(data.error ?? "Could not load estimate.");
        return;
      }

      const nextEstimate = (data.estimate ?? null) as ContractorEstimate | null;
      applyEstimateToState(nextEstimate);
    } catch {
      setError("Could not load estimate.");
    } finally {
      setLoading(false);
    }
  }, [applyEstimateToState, getToken, token]);

  useEffect(() => {
    if (!autoLoad || initialEstimate) return;
    loadEstimate();
  }, [autoLoad, initialEstimate, loadEstimate]);

  useEffect(() => {
    if (!initialEstimate) return;
    // Each copy from the page is applied once. Applying it again after a save
    // would put back what was there before the save.
    if (seenInitialEstimate.current === initialEstimate) return;
    seenInitialEstimate.current = initialEstimate;
    if (canEdit && dirty) return;

    applyEstimateToState(initialEstimate);
  }, [applyEstimateToState, canEdit, dirty, initialEstimate]);

  useEffect(() => {
    setEntries((current) => {
      const withoutDraftAdds = current.filter((entry) => !entry.isDraftAdd);
      return mergeDraftAddEntries(
        withoutDraftAdds,
        estimate?.line_items ?? [],
        pricingMode,
        current
      );
    });
  }, [draftAddSuggestions, pricingMode]);

  const pricingModeByCategory = useMemo(() => {
    const map = buildPricingModeMap(
      scopeItems,
      estimate?.line_items ?? [],
      pricingMode
    );

    for (const suggestion of draftAddSuggestions) {
      const category = suggestion.category ?? "other";
      if (!(category in map)) {
        map[category] = pricingMode;
      }
    }

    return map;
  }, [scopeItems, estimate?.line_items, pricingMode, draftAddSuggestions]);

  const activeEstimateEntries = useMemo(
    () => activeEntries(entries, pricingMode),
    [entries, pricingMode]
  );

  const computedMinTotal = useMemo(
    () => draftMinTotal(activeEstimateEntries),
    [activeEstimateEntries]
  );

  const computedMaxTotal = useMemo(
    () => draftMaxTotal(activeEstimateEntries),
    [activeEstimateEntries]
  );

  const computedTotal = useMemo(
    () => draftTotal(activeEstimateEntries),
    [activeEstimateEntries]
  );

  const hasPricing = computedMinTotal > 0 || computedMaxTotal > 0;

  const generateDraft = useCallback(async () => {
    setGenerating(true);
    setError(null);
    setMessage(null);

    // Whatever goes wrong, stop loading: the scope can still be reviewed and
    // priced by hand without a draft.
    let nextEstimate: ContractorEstimate;
    try {
      const response = await reviewAuthenticatedFetch(
        getToken,
        token,
        "/estimate/generate",
        { method: "POST" }
      );
      const data = await response.json();
      if (!response.ok) {
        setError(data.error ?? "Could not draft prices. Add your own below.");
        return;
      }
      nextEstimate = data.estimate as ContractorEstimate;
    } catch {
      setError("Could not draft prices. Add your own below.");
      return;
    } finally {
      setGenerating(false);
    }

    const nextPricingMode = inferGlobalPricingMode(
      scopeItems,
      nextEstimate.line_items ?? []
    );
    let nextEntries = mergeDraftAddEntries(
      buildDraftEntries({
        scopeItems,
        lineItems: nextEstimate.line_items ?? [],
        pricingModeByCategory: buildPricingModeMap(
          scopeItems,
          nextEstimate.line_items ?? [],
          nextPricingMode
        ),
      }),
      nextEstimate.line_items ?? [],
      nextPricingMode,
      []
    );

    const { entries: ratedEntries, applied } = await applyRatesToDraftEntries(
      nextEntries,
      nextPricingMode,
      signedInFetch
    );
    nextEntries = ratedEntries;
    const quotingFlat = priceInputModeRef.current === "flat";
    if (quotingFlat) {
      nextEntries = flattenEntriesToFlatCost(nextEntries);
    }

    setEstimate(nextEstimate);
    setPricingModeState(nextPricingMode);
    setEntries(nextEntries);
    setDirty(applied || quotingFlat);
    setMessage(
      applied
        ? "Prefilled with your saved rates. Review and adjust before submitting."
        : "Draft prices prefilled from local market averages. Review and adjust before submitting."
    );
  }, [getToken, scopeItems, signedInFetch, token]);

  useEffect(() => {
    if (
      loading ||
      generating ||
      !canEdit ||
      submitted ||
      hasPricing ||
      autoGenerateAttempted.current
    ) {
      return;
    }

    autoGenerateAttempted.current = true;
    void generateDraft();
  }, [canEdit, generateDraft, generating, hasPricing, loading, submitted]);

  // Start new estimates with the contractor's usual plan. People without an
  // account just don't have one.
  useEffect(() => {
    if (!canEdit || loading || usualPlanRequested.current) return;
    usualPlanRequested.current = true;

    void (async () => {
      try {
        const response = await signedInFetch("/api/contractor/payment-plan");
        if (!response.ok) return;
        const data = await response.json();
        const plan = (data.plan ?? null) as PaymentPlan | null;
        setCanSaveUsualPlan(Boolean(data.canSave));
        setUsualPaymentPlan(plan);
        if (plan?.length) setPaymentPlanState((current) => current ?? plan);
      } catch {
        // The plan is optional, so carry on without it.
      }
    })();
  }, [canEdit, loading, signedInFetch]);

  const getEntryForScopeItem = useCallback(
    (scopeItemId: string) =>
      entries.find((entry) => entry.scope_item_id === scopeItemId),
    [entries]
  );

  const getEntryForAddSuggestion = useCallback(
    (suggestionId: string) =>
      entries.find((entry) => entry.suggestion_id === suggestionId),
    [entries]
  );

  const getSectionEntry = useCallback(
    (category: string) => entries.find((entry) => entry.key === sectionEstimateKey(category)),
    [entries]
  );

  function markDirty() {
    setDirty(true);
    setMessage(null);
  }

  function setPaymentPlan(plan: PaymentPlan) {
    setPaymentPlanState(plan);
    markDirty();
  }

  function updateScopeItemEstimate(
    scopeItemId: string,
    patch: { labor_cost?: string; material_cost?: string }
  ) {
    setEntries((current) =>
      current.map((entry) =>
        entry.scope_item_id === scopeItemId ? { ...entry, ...patch } : entry
      )
    );
    markDirty();
  }

  function updateAddSuggestionEstimate(
    suggestionId: string,
    patch: { labor_cost?: string; material_cost?: string }
  ) {
    setEntries((current) =>
      current.map((entry) =>
        entry.suggestion_id === suggestionId ? { ...entry, ...patch } : entry
      )
    );
    markDirty();
  }

  function updateSectionEstimate(
    category: string,
    patch: { labor_cost?: string; material_cost?: string }
  ) {
    const key = sectionEstimateKey(category);
    setEntries((current) =>
      current.map((entry) => (entry.key === key ? { ...entry, ...patch } : entry))
    );
    markDirty();
  }

  function setPricingMode(mode: CategoryPricingMode) {
    if (mode === pricingMode) return;

    setPricingModeState(mode);
    setEntries((current) => {
      let next = current;
      const categories = [...new Set(scopeItems.map((item) => item.category))];

      for (const category of categories) {
        next = applyCategoryPricingMode(next, category, mode, scopeItems);
      }

      return next;
    });
    markDirty();
  }

  function setPriceInputMode(mode: EstimatePriceInputMode) {
    if (mode === priceInputMode) return;

    priceInputModeChosen.current = true;
    setPriceInputModeState(mode);
    if (mode === "flat") {
      setEntries((current) => flattenEntriesToFlatCost(current));
      markDirty();
    }
  }

  function applyCategoryPricingMode(
    current: DraftEstimateEntry[],
    category: string,
    mode: CategoryPricingMode,
    items: ScopeItem[]
  ) {
      const sectionKey = sectionEstimateKey(category);
      const categoryItems = items.filter((item) => item.category === category);
      const itemEntries = current.filter(
        (entry) => entry.category === category && !entry.isSection
      );
      const sectionEntry = current.find((entry) => entry.key === sectionKey);

      if (mode === "section") {
        const laborTotal = itemEntries.reduce((sum, entry) => {
          const { low } = estimateRangeBounds(
            Number(entry.labor_cost) || 0,
            Number(entry.material_cost) || 0
          );
          return sum + low;
        }, 0);
        const materialTotal = itemEntries.reduce((sum, entry) => {
          const { high } = estimateRangeBounds(
            Number(entry.labor_cost) || 0,
            Number(entry.material_cost) || 0
          );
          return sum + high;
        }, 0);

        return [
          ...current.filter((entry) => entry.category !== category),
          {
            clientId: sectionEntry?.clientId ?? crypto.randomUUID(),
            key: sectionKey,
            scope_item_id: null,
            suggestion_id: null,
            category,
            description: sectionEstimateDescription(category),
            labor_cost: String(sectionEntry?.labor_cost ?? laborTotal),
            material_cost: String(sectionEntry?.material_cost ?? materialTotal),
            isSection: true,
          },
        ];
      }

      return [
        ...current.filter((entry) => entry.key !== sectionKey),
        ...categoryItems.map((item) => {
          const existing = itemEntries.find(
            (entry) => entry.scope_item_id === item.id
          );
          return {
            clientId: existing?.clientId ?? crypto.randomUUID(),
            key: `item:${item.id}`,
            scope_item_id: item.id,
            suggestion_id: null,
            category: item.category,
            description: item.text,
            labor_cost: existing?.labor_cost ?? "0",
            material_cost: existing?.material_cost ?? "0",
            isSection: false,
          };
        }),
      ];
  }

  async function persistDraft() {
    const sourceEntries =
      priceInputMode === "flat" ? flattenEntriesToFlatCost(entries) : entries;
    const payload = serializeDraftEntries(
      sourceEntries,
      pricingModeByCategory,
      scopeItems
    ).map((item) => ({
      ...item,
      labor_cost: roundMoney(item.labor_cost),
      material_cost: roundMoney(item.material_cost),
    }));

    if (payload.length === 0) {
      throw new Error("Add at least one price before saving.");
    }

    const planProblem = paymentPlanProblem(paymentPlan ?? [], {
      minTotal: priceInputMode === "flat" ? computedMaxTotal : computedMinTotal,
      maxTotal: computedMaxTotal,
    });
    if (planProblem) {
      throw new Error(`Check your payment plan. ${planProblem}`);
    }

    const response = await reviewAuthenticatedFetch(getToken, token, "/estimate", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        line_items: payload,
        ...(paymentPlan ? { payment_plan: paymentPlan } : {}),
      }),
    });
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error ?? "Could not save estimate.");
    }

    const nextEstimate = data.estimate as ContractorEstimate;
    applyEstimateToState(nextEstimate);
    return nextEstimate;
  }

  async function saveDraft() {
    setSaving(true);
    setError(null);
    setMessage(null);

    try {
      await persistDraft();
      setMessage("Draft saved.");
    } catch (saveError) {
      setError(
        saveError instanceof Error ? saveError.message : "Could not save estimate."
      );
    } finally {
      setSaving(false);
    }
  }

  async function submitProposal() {
    setSubmitting(true);
    setError(null);
    setMessage(null);

    try {
      const flatQuoteNeedsSave =
        priceInputMode === "flat" &&
        entries.some((entry) => entry.labor_cost !== entry.material_cost);

      if (dirty || !estimate || flatQuoteNeedsSave) {
        await persistDraft();
      }

      const response = await reviewAuthenticatedFetch(
        getToken,
        token,
        "/estimate/submit",
        { method: "POST" }
      );
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error ?? "Could not submit estimate.");
      }

      const nextEstimate = data.estimate as ContractorEstimate;
      applyEstimateToState(nextEstimate);
      setMessage("Estimate submitted. The homeowner can now review your total.");
    } catch (submitError) {
      const message =
        submitError instanceof Error
          ? submitError.message
          : "Could not submit estimate.";
      setError(message);
      throw submitError instanceof Error ? submitError : new Error(message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <ContractorEstimateContext.Provider
      value={{
        loading,
        canEdit,
        submitted,
        reviewSubmitted,
        showEstimate,
        entries,
        pricingMode,
        priceInputMode,
        computedMinTotal,
        computedMaxTotal,
        computedTotal,
        generating,
        saving,
        submitting,
        dirty,
        message,
        error,
        getEntryForScopeItem,
        getEntryForAddSuggestion,
        getSectionEntry,
        updateScopeItemEstimate,
        updateAddSuggestionEstimate,
        updateSectionEstimate,
        setPricingMode,
        setPriceInputMode,
        generateDraft,
        saveDraft,
        submitProposal,
        persistDraftForReview: async () => {
          await persistDraft();
        },
        hasPricing,
        paymentPlan,
        setPaymentPlan,
        usualPaymentPlan,
        canSaveUsualPlan,
        markUsualPaymentPlan: setUsualPaymentPlan,
      }}
    >
      {children}
    </ContractorEstimateContext.Provider>
  );
}

export function useContractorEstimate() {
  const context = useContext(ContractorEstimateContext);
  if (!context) {
    throw new Error(
      "useContractorEstimate must be used within ContractorEstimateProvider"
    );
  }
  return context;
}

export function useOptionalContractorEstimate() {
  return useContext(ContractorEstimateContext);
}

export function formatEstimateTotal(total: number) {
  return formatCurrency(total);
}
