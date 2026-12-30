export type OwnerProjectTab = "details" | "quotes" | "activity";

/** Reads `?tab=`, including names that older contractor emails still link to. */
export function parseOwnerProjectTab(
  value: string | null | undefined
): OwnerProjectTab {
  switch (value) {
    case "quotes":
    case "reviewed-scopes":
      return "quotes";
    case "activity":
    case "needs-attention":
      return "activity";
    default:
      return "details";
  }
}
