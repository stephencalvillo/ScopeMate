# ScopeBuddy — Design system

ScopeBuddy uses a **blueprint** look: square shapes, thin black lines, hard black shadows and one blueprint-blue accent. It started from the Figma file (`VO7eG1qzI0BQcv2XHYY3PA`, node `1938:40`) and now covers the marketing site, sign-in, get started, the logged-in app, the contractor portal and shared review links.

The goal is a tool that feels like a construction drawing: precise, calm and easy to scan. Every rule below serves that.

## Layout

| Rule | How | Why |
|---|---|---|
| Margin lines | `.blueprint-rails` draws 1px vertical lines at the content edges (hidden under 768px) | Frames every page like a drawing sheet |
| Section dividers | `.blueprint-main > section` gets a 1px bottom border | Sections read as panels on one sheet |
| Content width | `--blueprint-content-width`: 72rem on marketing, 80rem in the app shells | Wider columns for information-heavy app screens |
| Edge-to-edge grids | Card groups sit flush with the rails and divider, separated by 1px lines (`gap-px` on a black background) | Boxes become cells in the drawing, not floating cards |
| Sticky app header | The logged-in header (`data-sticky-header`) stays pinned; a project bar slides down under it once the title and Share button scroll away | Keeps the project name and Share project in reach on long pages |

Sticky sidebars and the confirm-step auto-scroll read the header height (and `--project-bar-height`) so nothing slides underneath the pinned bars.

## Color

| Token | Value | Use |
|---|---|---|
| `--blueprint-line` | `#171717` | Lines, borders, text |
| `--blueprint-blue` | `#1f4fd1` | Primary buttons, accent labels |
| `--accent` / `--accent-foreground` | `#dbe6fb` / `#0f2f7a` | Pale blue fills, icon circles, warning badge |
| `neutral-50`–`200` | Overridden in `@theme` with a faint blue hue | Hover, active and selected fills |
| `--border` | `#e3e7ef` | Light dividers inside surfaces |
| `--muted` | `#171717` | Body and secondary text are black |

Gold and warm greys were removed everywhere (including Tailwind `amber` and `stone`). **Why:** one cool accent reads as a single blueprint system, and black body text is easier to read than grey.

Grey stays only where it carries meaning: placeholders, small icons, and done/not-started progress steps.

## Type

- **Font:** Manrope (`next/font/google`, `--font-manrope`).
- **Headings:** bold by default (`h1`–`h6` in `@layer base`).
- **Section headers and form labels:** semibold black. This includes the `Label` primitive and scope list category titles.
- **Labels are never all caps.** Use bold or semibold mixed case, with no uppercase eyebrow tracking.

## Shape and shadow

- **Corners:** square everywhere (`--radius-control: 0px`, `rounded-none`). Only small dots and avatars stay round.
- **Hard shadows:** no blur, solid black, sharp corners.
  - Cards in product previews and dialogs: `shadow-[8px_8px_0_0_#000]`.
  - Menus and dropdowns: 4px.
  - Floating docks: `drop-shadow-[6px_6px_0_#000]`.
- **Soft blurred shadows** were removed. **Why:** hard offsets match the drawing style and stay crisp at any size.

## Components

| Component | Rule |
|---|---|
| Primary button | Flat blueprint blue, 1px black border, bold text. No shine or gradient. Hard 4px shadow on hover only; presses 2px into a 2px shadow. |
| Secondary / outline button | White, 1px black border, same hover shadow. |
| Card | Square, 1px black border. |
| Input, textarea, select | Square, grey border that turns black on focus with a 1px black ring. |
| Answer chip (selected) | Bluish grey fill (`neutral-200`), black border, bold black text. Kept distinct from the blue primary button so the next action stands out from chosen answers. |
| Label + field | Wrap the pair in `flex flex-col gap-1` (4px). `space-y-*` does not work here because `<label>` is inline. |
| Clerk sign-in | Styled in `lib/clerk/appearance.ts` with Tailwind `!` overrides, because Clerk's own CSS otherwise wins. |

## Footer

The footer is black, with a fading white grid and the large ScopeBuddy wordmark drawn in white. The wordmark is pushed slightly past the bottom edge (`translate-y-[18%]`) so no gap shows beneath the letters, and the grid fades out before it reaches the logo.

## Behavior fixes made alongside the restyle

- **Confirm steps auto-scroll** (`review-confirm-steps.tsx`): the scroll now re-measures its target every frame. **Why:** the previous step collapses while the page scrolls, so a one-time target overshot and hid the top of the next step.
- **Header Get Started** (`header-get-started.tsx`): stays hidden until the hero call to action scrolls away, so the hero has one clear action.
