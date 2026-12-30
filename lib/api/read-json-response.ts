/**
 * Reads an API response. Errors from the host itself (too large, timed out)
 * arrive as plain text, which would otherwise surface as a browser parsing
 * error such as "The string did not match the expected pattern."
 */
export async function readJsonResponse(response: Response, fallback: string) {
  const data = await response.json().catch(() => null);

  if (!response.ok || data === null) {
    if (typeof data?.error === "string") throw new Error(data.error);
    if (response.status === 413) {
      throw new Error("Those images are too large to send. Try fewer or smaller ones.");
    }
    throw new Error(fallback);
  }

  return data;
}
