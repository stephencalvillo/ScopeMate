export type OwnerProjectTab = "details" | "estimates" | "activity";

/** Reads `?tab=`, including names from older links and emails. */
export function parseOwnerProjectTab(
  value: string | null | undefined
): OwnerProjectTab {
  switch (value) {
    case "estimates":
    case "quotes":
    case "reviewed-scopes":
      return "estimates";
    case "activity":
    case "needs-attention":
      return "activity";
    default:
      return "details";
  }
}
