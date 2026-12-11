# Admin screen catalog

Internal tool for previewing homeowner and contractor pages with mock data.

| Route | Purpose |
|---|---|
| `/adminpanel/screens/homeowner` | Homeowner user flows, all screens, side-by-side preview |
| `/adminpanel/screens/contractor` | Contractor user flows, all screens, side-by-side preview |
| `/adminpanel/preview/[screenId]?state=[stateId]` | Embeddable preview of one screen state (admin-only) |

Both flow pages are linked from the dashboard's Screen catalog section. Access requires admin configuration (`ADMIN_EMAILS` or `ADMIN_USER_IDS`).

## When to update the catalog

Add or update a catalog entry whenever you ship a **new user-facing page** in:

- `app/(dashboard)/` (homeowner app — excludes `design-system/`)
- `app/(contractor)/` (contractor portal and onboarding)
- `app/review/` (share-link review flow)

Do **not** catalog marketing pages, auth pages, admin routes, or the design-system browser.

One catalog entry = **one page**, not one tab. Tabs stay interactive inside the project-detail preview.

## Checklist for a new screen

1. **Register the screen** in `lib/admin/screen-catalog.ts`
   - Set `productionPath` to match the app route (e.g. `/projects/[id]`)
   - Pick `audience`: `homeowner` or `contractor`

2. **Verify sync**
   ```bash
   npm run check:screen-catalog
   ```
   CI runs this on every push/PR to `main` once `.github/workflows/ci.yml` is on the remote (requires a GitHub token with `workflow` scope to push workflow files).

3. **Scaffold starter entry** (if the check fails)
   ```bash
   npm run screen-catalog:scaffold
   ```

4. **Add mock data** in `lib/admin/fixtures/` when the page loads from APIs

5. **Add a preview renderer** in `components/admin/preview/admin-preview-screen.tsx`

6. **Add its states** in `lib/admin/screen-states.ts` (main, empty, edge case, error, loading), build their fixtures in `lib/admin/fixtures/variants.ts` and switch on `stateId` in the preview renderer

7. **Put the states in a flow** in `lib/admin/user-flows.ts`. The flows view lists every state no flow reaches yet

8. **Add preview API routes** under `app/api/admin/preview/` if client tabs or forms fetch data after load (see homeowner project detail for the pattern)

## Key files

| File | Role |
|---|---|
| `lib/admin/screen-catalog.ts` | Source of truth for screen list and counts |
| `lib/admin/screen-states.ts` | Every state of each screen (empty, edge case, error, loading) |
| `lib/admin/user-flows.ts` | User journeys: steps are screen states, arrows say what the user did |
| `lib/admin/fixtures/variants.ts` | Fixture changes per state |
| `lib/admin/fixtures/` | Mock project, contractor, and tab data |
| `components/admin/preview/admin-preview-screen.tsx` | Maps screen IDs to rendered UI |
| `scripts/check-screen-catalog.mjs` | Route ↔ catalog sync check |

## Preview conventions

- Preview routes use fixtures, not production URLs or real Supabase rows.
- Preview API routes take `screenId` or `screenId.stateId` as their path segment, so tab data matches the state.
- Project detail tabs use `ProjectPreviewContext` (`detailPath` + `apiBasePath`) so tab navigation and tab APIs work inside the iframe.
- `/adminpanel/preview/*` allows same-origin iframe embedding only.
