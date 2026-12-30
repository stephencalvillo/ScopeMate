/**
 * Every state a catalogued screen can be in, for the admin screen catalog and
 * user flows. Each state renders from fixtures in
 * `components/admin/preview/admin-preview-screen.tsx`.
 *
 * The first state of each screen is its default.
 */

export type ScreenStateKind = "main" | "empty" | "edge" | "error" | "loading";

export type ScreenState = {
  id: string;
  label: string;
  kind: ScreenStateKind;
  /** When the user sees this state. */
  note: string;
};

export const SCREEN_STATE_KIND_LABELS: Record<ScreenStateKind, string> = {
  main: "Main",
  empty: "Empty",
  edge: "Edge case",
  error: "Error",
  loading: "Loading",
};

export const SCREEN_STATES: Record<string, ScreenState[]> = {
  "homeowner-projects-list": [
    {
      id: "default",
      label: "With projects",
      kind: "main",
      note: "A homeowner with at least one project.",
    },
    {
      id: "empty",
      label: "No projects yet",
      kind: "empty",
      note: "Signed up without a project, or deleted every project.",
    },
  ],
  "homeowner-projects-new": [
    {
      id: "default",
      label: "Describe the project",
      kind: "main",
      note: "Blank description form. Submitting creates the project and generates a scope.",
    },
  ],
  "homeowner-project-setup": [
    {
      id: "default",
      label: "Finishing account",
      kind: "loading",
      note: "First step right after sign-up.",
    },
    {
      id: "claim",
      label: "Saving the guest project",
      kind: "loading",
      note: "The guest project is being moved to the new account.",
    },
    {
      id: "load",
      label: "Loading the project",
      kind: "loading",
      note: "Claim worked; fetching the project before redirecting.",
    },
    {
      id: "error",
      label: "Setup failed",
      kind: "error",
      note: "Claiming or loading failed. The homeowner can retry or go to the project.",
    },
  ],
  "homeowner-project-detail": [
    {
      id: "default",
      label: "Contractors reviewing",
      kind: "main",
      note: "Shared project with a share link, one contractor reviewing and one estimate in.",
    },
    {
      id: "guest",
      label: "Guest draft",
      kind: "edge",
      note: "Created from the marketing site before signing up. Save draft asks them to sign up.",
    },
    {
      id: "walkthrough",
      label: "Confirm and share",
      kind: "main",
      note: "Signed-in homeowner who has not finished the first-time walkthrough.",
    },
    {
      id: "not-shared",
      label: "Finished, not shared yet",
      kind: "empty",
      note: "Walkthrough finished but no contractor has been sent the scope.",
    },
    {
      id: "no-scope",
      label: "Scope empty",
      kind: "edge",
      note: "Generation failed or every scope item was deleted.",
    },
    {
      id: "accepted",
      label: "Estimate accepted",
      kind: "main",
      note: "The homeowner accepted a contractor's estimate.",
    },
    {
      id: "change-waiting",
      label: "Change to approve",
      kind: "main",
      note: "The contractor proposed a new price or payment plan.",
    },
  ],
  "homeowner-project-review": [
    {
      id: "default",
      label: "Estimate with open suggestions",
      kind: "main",
      note: "Contractor submitted an estimate and suggestions the homeowner has not decided on.",
    },
    {
      id: "decided",
      label: "All suggestions decided",
      kind: "main",
      note: "Every suggestion accepted or declined. The contractor gets one email.",
    },
    {
      id: "accepted",
      label: "Estimate accepted",
      kind: "main",
      note: "The homeowner accepted this estimate.",
    },
    {
      id: "other-accepted",
      label: "Another estimate accepted",
      kind: "edge",
      note: "The homeowner picked a different contractor, so this one is closed out.",
    },
    {
      id: "rejected",
      label: "Estimate rejected",
      kind: "edge",
      note: "The homeowner rejected this estimate.",
    },
    {
      id: "no-estimate",
      label: "Review without estimate",
      kind: "edge",
      note: "The contractor submitted notes and suggestions but no prices.",
    },
  ],
  "contractor-dashboard": [
    {
      id: "default",
      label: "Active projects",
      kind: "main",
      note: "Contractor with client projects of their own.",
    },
    {
      id: "in-review",
      label: "In review tab",
      kind: "main",
      note: "Homeowner projects the contractor is reviewing or has bid on.",
    },
    {
      id: "history",
      label: "History tab",
      kind: "main",
      note: "Bids that were accepted, rejected or closed out.",
    },
    {
      id: "empty",
      label: "Brand-new contractor",
      kind: "empty",
      note: "Finished onboarding with no projects or bids yet.",
    },
  ],
  "contractor-projects-new": [
    {
      id: "default",
      label: "Describe the client project",
      kind: "main",
      note: "Blank form for a contractor starting a project for a client.",
    },
  ],
  "contractor-project-detail": [
    {
      id: "default",
      label: "Scope ready",
      kind: "main",
      note: "Client project with a generated scope, ready to share with the homeowner.",
    },
    {
      id: "no-scope",
      label: "Scope empty",
      kind: "edge",
      note: "Generation failed or every scope item was deleted.",
    },
  ],
  "contractor-bid-detail": [
    {
      id: "default",
      label: "Submitted, waiting",
      kind: "main",
      note: "Estimate submitted and the homeowner has not decided.",
    },
    {
      id: "accepted",
      label: "Accepted",
      kind: "main",
      note: "The homeowner accepted this bid.",
    },
    {
      id: "rejected",
      label: "Rejected",
      kind: "edge",
      note: "The homeowner rejected this bid.",
    },
    {
      id: "not-selected",
      label: "Not selected",
      kind: "edge",
      note: "The homeowner accepted another contractor's bid.",
    },
    {
      id: "expired",
      label: "Link expired",
      kind: "edge",
      note: "The review link expired before the homeowner decided.",
    },
  ],
  "contractor-business": [
    {
      id: "default",
      label: "Edit business info",
      kind: "main",
      note: "Prefilled with the saved profile.",
    },
  ],
  "contractor-rates": [
    {
      id: "default",
      label: "Saved rates",
      kind: "main",
      note: "Default labour and material rates by category.",
    },
  ],
  "contractor-billing": [
    {
      id: "default",
      label: "Free plan",
      kind: "main",
      note: "Billing is on and the contractor has not upgraded yet.",
    },
    {
      id: "pro",
      label: "Pro, renewing",
      kind: "main",
      note: "Active Contractor Pro subscription that renews each month.",
    },
    {
      id: "ending",
      label: "Pro, cancelled",
      kind: "edge",
      note: "Cancelled in the Stripe portal; Pro lasts until the period ends.",
    },
    {
      id: "past-due",
      label: "Payment failed",
      kind: "error",
      note: "Stripe could not charge the card and is retrying; Pro stays on.",
    },
    {
      id: "off",
      label: "Billing not set up",
      kind: "empty",
      note: "No Stripe keys on this server, so everyone keeps Pro features.",
    },
  ],
  "contractor-onboarding": [
    {
      id: "default",
      label: "Prefilled profile",
      kind: "main",
      note: "Name and company carried over from sign-up or a share link.",
    },
    {
      id: "blank",
      label: "Blank profile",
      kind: "empty",
      note: "Signed up directly with nothing to prefill.",
    },
  ],
  "contractor-complete-setup": [
    {
      id: "default",
      label: "Setting up",
      kind: "loading",
      note: "Right after contractor sign-up.",
    },
    {
      id: "error",
      label: "Setup failed",
      kind: "error",
      note: "The account could not be finished. The contractor can retry.",
    },
  ],
  "contractor-review-share-link": [
    {
      id: "default",
      label: "Editing the estimate",
      kind: "main",
      note: "Signed-in contractor pricing the scope and adding suggestions.",
    },
    {
      id: "signed-out-prompt",
      label: "Signed out, first open",
      kind: "main",
      note: "Opened a homeowner's share link without an account. The sign-up dialog opens.",
    },
    {
      id: "signed-out-browsing",
      label: "Browsing before sign-up",
      kind: "edge",
      note: "Closed the sign-up dialog. They can read the scope but pricing is locked.",
    },
    {
      id: "linking",
      label: "Linking the account",
      kind: "loading",
      note: "Just signed up from the share link; the review is being attached to the account.",
    },
    {
      id: "identity-gate",
      label: "Confirm identity",
      kind: "main",
      note: "Opened an emailed invitation for the first time.",
    },
    {
      id: "unlock",
      label: "Read-only, needs unlock",
      kind: "edge",
      note: "Invitation accepted on another device or by someone else; editing needs the email code.",
    },
    {
      id: "submitted-dialog",
      label: "Just submitted",
      kind: "main",
      note: "Confirmation right after submitting the estimate.",
    },
    {
      id: "submitted",
      label: "Submitted, waiting",
      kind: "main",
      note: "Estimate submitted; waiting on the homeowner.",
    },
    {
      id: "accepted",
      label: "Estimate accepted",
      kind: "main",
      note: "The homeowner accepted this estimate.",
    },
    {
      id: "change-waiting",
      label: "Change waiting",
      kind: "main",
      note: "A new price or payment plan is waiting for the homeowner.",
    },
    {
      id: "rejected",
      label: "Estimate rejected",
      kind: "edge",
      note: "The homeowner rejected this estimate.",
    },
    {
      id: "closed",
      label: "Project closed",
      kind: "edge",
      note: "The homeowner accepted another contractor, so this review closed out.",
    },
    {
      id: "expired",
      label: "Link expired or revoked",
      kind: "error",
      note: "The link expired, was revoked, or the token is wrong.",
    },
    {
      id: "loading",
      label: "Loading",
      kind: "loading",
      note: "While the review loads.",
    },
    {
      id: "homeowner-recipient",
      label: "Homeowner opens contractor's link",
      kind: "main",
      note: "A contractor shared their client project with the homeowner, who is not signed in.",
    },
  ],
};

export const DEFAULT_STATE_ID = "default";

export function getScreenStates(screenId: string): ScreenState[] {
  return (
    SCREEN_STATES[screenId] ?? [
      { id: DEFAULT_STATE_ID, label: "Default", kind: "main", note: "" },
    ]
  );
}

export function getScreenState(screenId: string, stateId?: string | null) {
  const states = getScreenStates(screenId);
  return states.find((state) => state.id === stateId) ?? states[0];
}

/** Preview iframe URL for a screen in a given state. */
export function getStatePreviewPath(screenId: string, stateId?: string | null) {
  const base = `/adminpanel/preview/${screenId}`;
  return stateId && stateId !== DEFAULT_STATE_ID
    ? `${base}?state=${encodeURIComponent(stateId)}`
    : base;
}

/**
 * Preview API routes take one path segment: `screenId` or `screenId.stateId`,
 * so client tabs fetch data that matches the state.
 */
export function toPreviewKey(screenId: string, stateId?: string | null) {
  return stateId && stateId !== DEFAULT_STATE_ID
    ? `${screenId}.${stateId}`
    : screenId;
}

export function parsePreviewKey(key: string) {
  const [screenId, stateId] = key.split(".", 2);
  return { screenId, stateId: stateId ?? DEFAULT_STATE_ID };
}
