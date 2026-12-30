type GetToken = () => Promise<string | null>;

/**
 * Requests made from a contractor's review page. Contractors who open an
 * emailed link may have no account: the review cookie they got when they
 * confirmed their details proves who they are. So send proof of sign-in when
 * there is one, but never require it.
 */
export async function reviewAuthenticatedFetch(
  getToken: GetToken,
  token: string,
  path: string,
  init?: RequestInit
) {
  const sessionToken = await getToken().catch(() => null);
  const headers = new Headers(init?.headers);
  if (sessionToken) headers.set("Authorization", `Bearer ${sessionToken}`);

  return fetch(`/api/review/${token}${path}`, {
    ...init,
    headers,
    credentials: "include",
  });
}
