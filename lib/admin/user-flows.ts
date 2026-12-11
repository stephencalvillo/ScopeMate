import type { ScreenAudience } from "@/lib/admin/screen-catalog";
import {
  SCREEN_STATES,
  getScreenStates,
  type ScreenState,
} from "@/lib/admin/screen-states";

/**
 * User journeys for the admin catalog. Each step is one screen in one state
 * (see `lib/admin/screen-states.ts`). Row 0 is the main path; later rows are
 * branches and edge cases. A step may show a screen from the other audience
 * when the journey crosses over (a homeowner opening a contractor's link).
 */

export type UserFlowStep = {
  id: string;
  screenId: string;
  stateId: string;
  column: number;
  row: number;
};

export type UserFlowEdge = {
  from: string;
  to: string;
  /** What the user does (or what happens) to move from one step to the next. */
  label: string;
};

export type UserFlow = {
  id: string;
  audience: ScreenAudience;
  title: string;
  description: string;
  steps: UserFlowStep[];
  edges: UserFlowEdge[];
};

function step(
  id: string,
  screenId: string,
  stateId: string,
  column: number,
  row = 0
): UserFlowStep {
  return { id, screenId, stateId, column, row };
}

function edge(from: string, to: string, label: string): UserFlowEdge {
  return { from, to, label };
}

export const USER_FLOWS: UserFlow[] = [
  /* ---------------- Homeowner ---------------- */
  {
    id: "homeowner-guest-first-project",
    audience: "homeowner",
    title: "First project as a guest",
    description:
      "Describes a project on the marketing site, gets a scope, then signs up to keep it.",
    steps: [
      step("guest", "homeowner-project-detail", "guest", 0),
      step("setup", "homeowner-project-setup", "default", 1),
      step("claim", "homeowner-project-setup", "claim", 2),
      step("load", "homeowner-project-setup", "load", 3),
      step("walkthrough", "homeowner-project-detail", "walkthrough", 4),
      step("finished", "homeowner-project-detail", "not-shared", 5),
      step("no-scope", "homeowner-project-detail", "no-scope", 0, 1),
      step("setup-error", "homeowner-project-setup", "error", 2, 1),
    ],
    edges: [
      edge("guest", "setup", "Save draft, signs up"),
      edge("setup", "claim", "Account ready"),
      edge("claim", "load", "Project claimed"),
      edge("load", "walkthrough", "Redirects to project"),
      edge("walkthrough", "finished", "Finish"),
      edge("guest", "no-scope", "Generation fails"),
      edge("claim", "setup-error", "Claim fails"),
    ],
  },
  {
    id: "homeowner-new-project",
    audience: "homeowner",
    title: "New project, signed in",
    description:
      "A signed-in homeowner starts a project and sends it to contractors.",
    steps: [
      step("list-empty", "homeowner-projects-list", "empty", 0),
      step("new", "homeowner-projects-new", "default", 1),
      step("walkthrough", "homeowner-project-detail", "walkthrough", 2),
      step("finished", "homeowner-project-detail", "not-shared", 3),
      step("shared", "homeowner-project-detail", "default", 4),
      step("list", "homeowner-projects-list", "default", 0, 1),
      step("no-scope", "homeowner-project-detail", "no-scope", 2, 1),
    ],
    edges: [
      edge("list-empty", "new", "New project"),
      edge("list", "new", "New project"),
      edge("new", "walkthrough", "Scope generated"),
      edge("walkthrough", "finished", "Finish"),
      edge("finished", "shared", "Shares link or invites"),
      edge("new", "no-scope", "Generation fails"),
    ],
  },
  {
    id: "homeowner-decide-proposal",
    audience: "homeowner",
    title: "Decide on a proposal",
    description:
      "A contractor submits a proposal; the homeowner works through suggestions and picks a contractor.",
    steps: [
      step("project", "homeowner-project-detail", "default", 0),
      step("review", "homeowner-project-review", "default", 1),
      step("decided", "homeowner-project-review", "decided", 2),
      step("accepted", "homeowner-project-review", "accepted", 3),
      step("project-accepted", "homeowner-project-detail", "accepted", 4),
      step("no-estimate", "homeowner-project-review", "no-estimate", 1, 1),
      step("rejected", "homeowner-project-review", "rejected", 2, 1),
      step("other", "homeowner-project-review", "other-accepted", 4, 1),
    ],
    edges: [
      edge("project", "review", "Opens a sent scope"),
      edge("review", "decided", "Decides every suggestion"),
      edge("decided", "accepted", "Accept proposal"),
      edge("accepted", "project-accepted", "Back to project"),
      edge("project", "no-estimate", "Contractor sent no prices"),
      edge("review", "rejected", "Reject estimate"),
      edge("project-accepted", "other", "Opens another contractor's scope"),
    ],
  },
  {
    id: "homeowner-contractor-link",
    audience: "homeowner",
    title: "Opens a contractor's link",
    description:
      "A contractor scoped the job and shared it; the homeowner opens the link and claims the project.",
    steps: [
      step("link", "contractor-review-share-link", "homeowner-recipient", 0),
      step("setup", "homeowner-project-setup", "claim", 1),
      step("project", "homeowner-project-detail", "not-shared", 2),
      step("expired", "contractor-review-share-link", "expired", 0, 1),
    ],
    edges: [
      edge("link", "setup", "Signs up to keep it"),
      edge("setup", "project", "Project claimed"),
      edge("link", "expired", "Link expired or revoked"),
    ],
  },

  /* ---------------- Contractor ---------------- */
  {
    id: "contractor-share-link",
    audience: "contractor",
    title: "Review from a share link",
    description:
      "A new contractor opens a homeowner's share link, signs up, prices the scope and hears back.",
    steps: [
      step("prompt", "contractor-review-share-link", "signed-out-prompt", 0),
      step("linking", "contractor-review-share-link", "linking", 1),
      step("editing", "contractor-review-share-link", "default", 2),
      step("just-submitted", "contractor-review-share-link", "submitted-dialog", 3),
      step("waiting", "contractor-review-share-link", "submitted", 4),
      step("accepted", "contractor-review-share-link", "accepted", 5),
      step("browsing", "contractor-review-share-link", "signed-out-browsing", 0, 1),
      step("rejected", "contractor-review-share-link", "rejected", 5, 1),
      step("expired", "contractor-review-share-link", "expired", 1, 1),
      step("closed", "contractor-review-share-link", "closed", 5, 2),
    ],
    edges: [
      edge("prompt", "linking", "Signs up in the dialog"),
      edge("linking", "editing", "Review attached"),
      edge("editing", "just-submitted", "Submit estimate"),
      edge("just-submitted", "waiting", "Closes dialog"),
      edge("waiting", "accepted", "Homeowner accepts"),
      edge("prompt", "browsing", "Closes the dialog"),
      edge("waiting", "rejected", "Homeowner rejects"),
      edge("prompt", "expired", "Link expired or revoked"),
      edge("waiting", "closed", "Homeowner picks someone else"),
    ],
  },
  {
    id: "contractor-email-invite",
    audience: "contractor",
    title: "Review from an emailed invite",
    description:
      "A homeowner invited the contractor by email; they confirm who they are, then review.",
    steps: [
      step("gate", "contractor-review-share-link", "identity-gate", 0),
      step("editing", "contractor-review-share-link", "default", 1),
      step("just-submitted", "contractor-review-share-link", "submitted-dialog", 2),
      step("unlock", "contractor-review-share-link", "unlock", 1, 1),
      step("loading", "contractor-review-share-link", "loading", 0, 1),
      step("expired", "contractor-review-share-link", "expired", 0, 2),
    ],
    edges: [
      edge("gate", "editing", "Confirms name and email"),
      edge("editing", "just-submitted", "Submit estimate"),
      edge("gate", "unlock", "Reopens on another device"),
      edge("unlock", "editing", "Enters the email code"),
      edge("loading", "expired", "Invite expired or revoked"),
    ],
  },
  {
    id: "contractor-direct-signup",
    audience: "contractor",
    title: "Signs up directly",
    description:
      "A contractor signs up from the contractors page and starts a project for a client.",
    steps: [
      step("setup", "contractor-complete-setup", "default", 0),
      step("onboarding", "contractor-onboarding", "blank", 1),
      step("dashboard", "contractor-dashboard", "empty", 2),
      step("new", "contractor-projects-new", "default", 3),
      step("project", "contractor-project-detail", "default", 4),
      step("link", "contractor-review-share-link", "homeowner-recipient", 5),
      step("setup-error", "contractor-complete-setup", "error", 0, 1),
      step("onboarding-prefilled", "contractor-onboarding", "default", 1, 1),
      step("no-scope", "contractor-project-detail", "no-scope", 4, 1),
    ],
    edges: [
      edge("setup", "onboarding", "Account created"),
      edge("onboarding", "dashboard", "Saves profile"),
      edge("dashboard", "new", "Start a client project"),
      edge("new", "project", "Scope generated"),
      edge("project", "link", "Shares with the homeowner"),
      edge("setup", "setup-error", "Setup fails"),
      edge("setup-error", "onboarding-prefilled", "Continue to profile setup"),
      edge("new", "no-scope", "Generation fails"),
    ],
  },
  {
    id: "contractor-track-bids",
    audience: "contractor",
    title: "Track bids",
    description:
      "A returning contractor checks on jobs and bids from the dashboard tabs.",
    steps: [
      step("active", "contractor-dashboard", "default", 0),
      step("accepted-job", "contractor-review-share-link", "accepted", 1),
      step("in-review", "contractor-dashboard", "in-review", 0, 1),
      step("waiting", "contractor-review-share-link", "submitted", 1, 1),
      step("history", "contractor-dashboard", "history", 0, 2),
      step("bid-rejected", "contractor-bid-detail", "rejected", 1, 2),
      step("bid-not-selected", "contractor-bid-detail", "not-selected", 1, 3),
      step("bid-expired", "contractor-bid-detail", "expired", 1, 4),
    ],
    edges: [
      edge("active", "accepted-job", "Opens an accepted job"),
      edge("in-review", "waiting", "Opens a bid"),
      edge("history", "bid-rejected", "Rejected bid"),
      edge("history", "bid-not-selected", "Someone else picked"),
      edge("history", "bid-expired", "Link expired"),
    ],
  },
  {
    id: "contractor-settings",
    audience: "contractor",
    title: "Settings",
    description: "Business details and saved rates, from the account menu.",
    steps: [
      step("dashboard", "contractor-dashboard", "default", 0),
      step("business", "contractor-business", "default", 1),
      step("rates", "contractor-rates", "default", 1, 1),
    ],
    edges: [
      edge("dashboard", "business", "Business info"),
      edge("dashboard", "rates", "Saved rates"),
    ],
  },
];

export function getFlowsByAudience(audience: ScreenAudience) {
  return USER_FLOWS.filter((flow) => flow.audience === audience);
}

export function getFlowById(flowId: string) {
  return USER_FLOWS.find((flow) => flow.id === flowId);
}

/** Screen states that no flow reaches yet, so gaps are easy to spot. */
export function getStatesWithoutFlow(audience: ScreenAudience) {
  const reached = new Set(
    USER_FLOWS.flatMap((flow) =>
      flow.steps.map((entry) => `${entry.screenId}:${entry.stateId}`)
    )
  );

  return Object.keys(SCREEN_STATES)
    .filter((screenId) => screenId.startsWith(audience))
    .flatMap((screenId) =>
      getScreenStates(screenId)
        .filter((state) => !reached.has(`${screenId}:${state.id}`))
        .map((state): { screenId: string; state: ScreenState } => ({
          screenId,
          state,
        }))
    );
}
