# ScopeBuddy — Roadmap

## Phase 1 - Homeowner MVP *(complete)*

**Build:**

- Authentication
- Project creation
- AI scope generation
- Scope editing
- Share links

**Success:** Homeowner can create and share a project.

---

## Phase 2 - Optional Context + Photos *(complete)*

**Build:**

- Photo uploads with drag-and-drop
- Smart follow-up questions (one at a time; categories: dimensions, materials, timeline, permits, trade scope)
- Answers sync to scope items automatically
- Share page: scope, summary, photos (grid + lightbox), location
- Floating share dock on project detail

**Rules:**

- Never require measurements (Small / Medium / Large / Not sure).
- Never block sharing.
- No completeness percentage or quote-readiness score.
- Frame follow-ups and photos as optional ways to help contractors quote more accurately.

**Future:** AI photo analysis.

---

## Phase 3 - Contractor Collaboration *(complete)*

**Plan:** [`PHASE_3_PLAN.md`](./PHASE_3_PLAN.md) · **Checklist:** [`PHASE_3_PUNCH_LIST.md`](./PHASE_3_PUNCH_LIST.md)

**Build:**

- Email contractor invitations (30-day expiry) + copy link fallback
- Contractor review mode at `/review/[token]` with submit-review gate
- Scope suggestions (add, edit, remove, note); editable until review submitted
- Homeowner **Needs attention** tab: accept, reject, or ask follow-up
- Reviewed scopes tab with snapshots; activity tab; cross-review auto-resolve

**Success:** A contractor can review a project and submit scope suggestions in under 5 minutes; the homeowner accepts or rejects each suggestion before it becomes part of the scope.

**Still out of scope:** Contractor accounts (Clerk), estimates, exact pricing.

---

## Phase 4 - Finish-Level Planning *(complete)*

**Plan:** [`PHASE_4_PLAN.md`](./PHASE_4_PLAN.md)

Optional project-wide finish level via follow-up question — not quotes.

**Shipped:** Materials follow-up with Builder grade / Elevated / High-end; answer syncs to scope.

---

## Phase 5 - Estimate Builder *(complete)*

**Plan:** [`PHASE_5_PLAN.md`](./PHASE_5_PLAN.md)

Contractors generate draft estimates from scope, edit line items, and submit proposals with a project total.

**Shipped:** Inline estimate editor on contractor review, AI draft prefill by location, homeowner proposal view, proposal-aware review-complete email, compare proposals on reviewed scopes tab.

---

## Phase 5.5 - Proposal Acceptance *(complete)*

**Build:**

- Homeowner accepts one proposal per project; others auto-declined
- Accepted / not selected badges on reviewed scopes and compare table
- Contractor outcome banners (accepted vs project closed)
- Floating accept dock when inline panel scrolls out of view
- Project status badge shows **Accepted** after selection
- Post-accept summary on project detail with link to winning proposal

**Rules:**

- One accepted proposal per project
- Non-selected contractors notified and closed out
- Acceptance is final (no undo in MVP)

**Before prod:** Run migration `012_proposal_acceptance.sql`.

---

## Phase 6 - Contractor Pro

**Plan:** [`PHASE_6_PLAN.md`](./PHASE_6_PLAN.md) · **Business / legal:** [`BUSINESS_CHECKLIST.md`](./BUSINESS_CHECKLIST.md)

**Status:** In progress — 6A, 6B and the 6C foundation shipped; 6E built in Stripe test mode. 6D′ and 6F are not built.

**Build (phased):**

| Slice | Focus | Status |
| --- | --- | --- |
| **6A** | Contractor accounts, profile, dashboard, invitation linking | Shipped — contractors can also start their own client projects |
| **6B** | Bid history | Shipped — bids list and per-bid detail in the contractor workspace |
| **6C** | Saved rates | Foundation shipped — rates page in the contractor workspace |
| **6D′** | Duplicate from past bid (replaces template library) | Not started |
| **6E** | Stripe subscription (Contractor Pro) | Built in test mode — billing page, checkout, portal, webhook sync; saving rates needs Pro. Going live needs the business steps in `BUSINESS_CHECKLIST.md`. See [`docs/BILLING.md`](./docs/BILLING.md) |
| **6F** | Contracts from accepted proposals | Proposed — see [`PHASE_6F_PLAN.md`](./PHASE_6F_PLAN.md) |

**Features:**

- Saved rates
- Duplicate from past bid
- Bid history
- **Contracts** — generate, send, and sign agreements in-app from accepted proposals (primary Pro hook)

Subscription product.

**Next up:** 6D′ duplicate from past bid, which builds on bid history and saved rates.

---

## Phase 6.5 - Scope Quality Pack

**Plan:** [`PHASE_6.5_PLAN.md`](./PHASE_6.5_PLAN.md)

**Status:** Partly shipped.

**Goal:** Richer optional context for contractors without becoming a pricing engine or blocking share.

| Slice | Focus | Status |
| --- | --- | --- |
| **6.5A** | Trade-aware quantity follow-ups (cabinets, hardscape, paint, etc.) | Partly shipped — room size and cabinet follow-ups; other trades not yet |
| **6.5B** | Photo types — current vs inspiration | Partly shipped — share and review pages read a photo type (default current); no way to set it on upload yet |
| **6.5C** | Visual finish tiers + homeowner-only planning bands | Not started |
| **6.5D** | Project readiness summary on contractor review | Shipped |

**Precedes:** Phase 7 marketplace / qualified leads.

---

## Shipped outside the phases (Sep–Dec 2026)

- Confirm-and-share walkthrough for new projects, then a two-column owner project page
- Mock-up studio: AI mock-ups of the project, with follow-up refinements
- Phone menu in the contractor portal
- Clearer estimate review for owners: accept or reject a proposal
- Blueprint restyle of the site and app, with a sticky project bar
- Share link previews with the project name and scope
- Safety and cost limits: per-user and per-IP limits on OpenAI features and guest projects, plus moderation of photo uploads and mock-up requests
- Feedback button for signed-in users
- Contractor emails when the homeowner decides on suggestions or changes the scope
- Admin screen catalog as user flows, with every screen state

---

## Phase 7 - Marketplace

- Homeowners request bids
- Contractors receive qualified leads
- Optional future business model

**Status:** Not started.

---

## Ideas not yet scheduled

- AI photo analysis (from Phase 2)
