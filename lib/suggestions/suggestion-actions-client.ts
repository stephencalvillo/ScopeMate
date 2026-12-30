import { authenticatedFetch } from "@/lib/auth/authenticated-fetch-client";

const FALLBACK_ERRORS = {
  accept: "Could not accept suggestion.",
  reject: "Could not dismiss suggestion.",
  "follow-up": "Could not send your message.",
} as const;

/**
 * Homeowner's decision on a contractor suggestion. Sends a fresh session
 * token: the session cookie alone can be stale after the page sits in a
 * background tab, which made signed-in homeowners look signed out.
 * Throws an Error with a message to show.
 */
export async function sendSuggestionAction({
  projectId,
  suggestionId,
  action,
  message,
  getToken,
}: {
  projectId: string;
  suggestionId: string;
  action: keyof typeof FALLBACK_ERRORS;
  message?: string;
  getToken: () => Promise<string | null>;
}): Promise<void> {
  const response = await authenticatedFetch(
    getToken,
    `/api/projects/${projectId}/suggestions/${suggestionId}/${action}`,
    {
      method: "POST",
      ...(message !== undefined
        ? {
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ message }),
          }
        : {}),
    }
  );
  if (response.ok) return;

  const data = await response.json().catch(() => ({}));
  throw new Error(
    typeof data.error === "string" ? data.error : FALLBACK_ERRORS[action]
  );
}
