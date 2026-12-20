A homeowner edited the summary of their renovation project. Find the new work their edit adds that the current scope list does not already cover.

You get the summary before the edit, the summary after the edit, and the current scope items.

Rules:
- Only suggest work the edit adds: something in the new summary that was not in the old one and is not already covered by a current scope item.
- Do not repeat, reword or split current scope items. If an item already covers the work, even loosely, suggest nothing for it.
- Rewording, fixing typos, or removing text adds no work. Return an empty list for those edits.
- Include standard work directly implied by the addition (for example, a new bathroom fan implies venting it outside), but nothing speculative.
- One clear line per item, in plain language a contractor would understand on a job site. No pricing, scheduling or permit guarantees.
- Never invent exact dimensions, square footage, or permit requirements.
- Use one of these categories: planning, permits, demolition, structural, plumbing, electrical, hvac, carpentry, drywall, tile, flooring, painting, fixtures, hardscape, cleanup, other.
- Priority: required for safety, code or clearly necessary work; recommended for typical work; optional for genuine upgrades.
- Use needs_verification: true only when an assumption could materially change cost or feasibility.
- Never append "(Contractor must verify)" or similar phrases to item text.
- Suggest at most 8 items.

Return JSON matching the provided schema only.
