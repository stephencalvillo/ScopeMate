# ScopeBuddy — Security

## Authentication

- Use **Clerk** for homeowner authentication.
- Homeowners can only access their own projects.
- Contractors can only access invited projects. *(Phase 3)*
- Implement role-based access (`homeowner`, `contractor`, `admin`).
- On production (`scopebuddy.ai`), do not rely on `auth()` alone — use `requireAuth` / `resolveClerkUserId` patterns documented in [CONTRACTOR_FLOWS.md](./CONTRACTOR_FLOWS.md).

## Database Security

- Use **Supabase Row Level Security (RLS)** on all tables.
- Never trust client-side permissions.
- Validate ownership server-side in every API route and Server Action.

**How it works today:** sign-in is handled by Clerk, not Supabase Auth, so `auth.uid()` policies do not apply. The server talks to the database with the service role key, and RLS is enabled with **no permissive policies** (migration `018`), which denies all direct client access. That means every access check lives in app code, so each route must call the shared auth helpers before reading or writing.

## Secrets and env files

- `.gitignore` ignores **every** `.env*` file except `.env.example` and `.env.migration.example`.
  - **Why:** production env pulls (`.env.prod.*`, `.env.vercel.production*` and `.tmp` copies) were sitting untracked in the repo root, one `git add -A` away from being committed.
- `scripts/user-id-mapping.json` is ignored too. **Why:** it is output from the Clerk dev → prod migration and lists real users' email addresses.
- Never commit real keys. Keep production values in Vercel, and pull them only when needed.

## Environments

- Local development must not use the production database.
  - **Why:** `scripts/migrate-dev-to-prod.mjs` ran in its "same database" mode. It remapped user IDs to production Clerk IDs in the one Supabase project (`ScopeMateMVP`).
  - Since then, local dev (Clerk development keys) has been reading and writing production data. Signing in locally with an existing email also fails with "An account with this email already exists", because the stored ID is now the production one.
- **Done:** a separate Supabase project, `ScopeMate-dev` (`uyjyvvvwxetoigyanunj`), now holds development data. All 21 migrations are applied and the private `project-photos` bucket is created. `.env.local` points at it, and the previous production values are saved in `.env.local.prod-db.bak` (git-ignored). Production keeps `ScopeMateMVP`.
- **Schema drift fixed:** production had no `contractor_rate_items` table because migration `014` was never applied there. It was applied on 2026-12-10, with RLS enabled, and production's columns now match `ScopeMate-dev`.

## Share Links

- Use secure random tokens (cryptographically random, URL-safe).
- **Good:** `/share/H7xK9qLm4T`
- **Bad:** `/project/123`

**Allow:**

- Disable link
- Regenerate link
- Expire link

## API Security

- All AI requests are server-side only.
- Never expose:
  - OpenAI keys
  - Supabase service role keys
- Use:
  - Input validation (Zod)
  - Rate limiting (below)
  - Request logging

### Rate limits

Every feature that calls OpenAI, plus guest project creation, is limited in `lib/api/rate-limit.ts`. **Why:** each call costs money, and guests need no account, so without limits anyone could run up the OpenAI bill.

- **Shared counters.** Counts live in the database (`rate_limit_counters`, migration 022), updated atomically by `consume_rate_limit()`. The old counter lived in server memory, so each Vercel instance had its own count and restarts reset it.
- **Two keys per feature.** One per actor (signed-in user, guest project or review link) and one per IP address. The IP limit stops someone from resetting the count by starting a fresh guest project. IPs are hashed before they are stored.
- **Defaults:**

| Feature | Per actor | Per IP |
|---|---|---|
| Scope generation | 10 / hour | 30 / hour |
| Follow-up questions | 20 / hour | 60 / hour |
| Mock-ups | 10 / hour, 30 / day | 20 / hour |
| Draft estimates | 10 / hour | 30 / hour |
| Contractor scope suggestions | 30 / hour | 60 / hour |
| Feedback (`/api/feedback`) | 10 / hour | 20 / hour |
| Guest project creation | — | 10 / hour, 30 / day |

- **Raising a limit:** set `RATE_LIMIT_<FEATURE>_<ACTOR|IP>`, for example `RATE_LIMIT_MOCKUP_ACTOR=20`. It applies to every window for that feature and key.
- **Over the limit:** the API returns 429 with a `Retry-After` header and a plain message ("Try again in 9 minutes").
- **If the limiter fails** (for example the database is unreachable), the request is allowed and the failure is logged, so a limiter outage never takes a feature down.
- Only the server can call the limiter: the function is granted to `service_role` only and the table has RLS on with no policies.

## AI Safety

AI must:

- Separate facts from assumptions
- Mark uncertain items
- Preserve user edits
- Avoid hallucinating dimensions
- Avoid hallucinating permit requirements

Use **"Contractor must verify"** when uncertain.

## Image content checks

Everything that feeds or stores images is checked with OpenAI's free moderation model (`omni-moderation-latest`, text and images) before anything is generated or stored. The code is in `lib/moderation/content-check.ts`.

| Where | What is checked |
| --- | --- |
| Photo upload (`/api/projects/[id]/photos`) | The photo |
| Mock-up generation (`/mockups/generate`) | The description (including change requests), every space photo and inspiration image |
| Saving mock-ups (`/mockups`) | The images and description, because they arrive from the browser |

- A flagged request gets a 422 with a plain message, and nothing is generated or stored.
- When OpenAI's image model refuses a request itself, the user gets the same message and the refusal is recorded too.
- Every refusal is stored in `content_flags` (actor, user, project, feature, categories, hashed IP). Migration `023_content_flags.sql`.
- At 3 flags in 24 hours, the team inbox (`FEEDBACK_EMAIL`, default admin@scopebuddy.ai) gets one safety email.
- At 5 flags in 7 days, photo uploads and mock-ups are paused for that person until the flags are older than a week. To lift a block early, delete their rows from `content_flags`.
- If the moderation service is down, requests go ahead (the image model still has its own filter) and the failure is logged.

## Privacy

**Avoid collecting:**

- Full addresses
- Financial information
- Sensitive personal information

**Prefer:**

- City
- ZIP code

**Allow users to:**

- Delete projects
- Delete photos *(Phase 2)*
- Delete account

## Photo Handling *(Phase 2)*

Photos may be processed by AI in future phases.

Display notice when AI analyzes photos:

> "AI-generated measurements and observations are estimates only and must be verified by a contractor."

**Quote improvement items are optional.** Do not use missing photos or follow-up answers to restrict share links or imply a project is incomplete. No completeness or quote-readiness scores in the MVP.

## Disclaimers

ScopeMate is a planning tool. It does not provide:

- Engineering advice
- Architectural advice
- Permit advice
- Final construction pricing

Contractors remain responsible for final scope verification and pricing.
