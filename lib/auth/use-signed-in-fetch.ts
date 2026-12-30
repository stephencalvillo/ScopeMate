"use client";

import { useCallback } from "react";
import { useAuth } from "@clerk/nextjs";

/**
 * `fetch` for our own API that carries fresh proof of who is signed in. The
 * sign-in cookie alone runs out after about a minute in the background, which
 * shows signed-in people "You need to sign in". Use this for every request a
 * signed-in person can make. Signed-out visitors get a plain request.
 */
export function useSignedInFetch() {
  const { getToken } = useAuth();

  return useCallback(
    async (path: string, init?: RequestInit) => {
      const token = await getToken().catch(() => null);
      const headers = new Headers(init?.headers);
      if (token) headers.set("Authorization", `Bearer ${token}`);
      return fetch(path, { ...init, headers, credentials: "include" });
    },
    [getToken]
  );
}
