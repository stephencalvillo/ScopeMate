import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { resolveClerkUserIdFromRequest } from "@/lib/auth/clerk";
import {
  REVIEW_VIEWER_COOKIE,
  REVIEW_VIEWER_COOKIE_MAX_AGE_SECONDS,
} from "@/lib/contractor/constants";
import { isLinkPreviewBot } from "@/lib/contractor/link-preview-bots";

const isPublicRoute = createRouteMatcher([
  "/",
  "/homeowners(.*)",
  "/contractors(.*)",
  "/sign-in(.*)",
  "/sign-up(.*)",
  "/share(.*)",
  "/review(.*)",
  // Link preview image for the whole site; crawlers are never signed in.
  "/opengraph-image(.*)",
  "/api/share(.*)",
  "/api/review(.*)",
  "/api/webhooks/clerk(.*)",
  "/api/webhooks/stripe(.*)",
  "/api/projects/guest",
]);

const isProjectDetailRoute = createRouteMatcher([
  "/projects/:id",
  "/projects/:id/setup",
]);

const isAdminPanelRoute = createRouteMatcher(["/adminpanel(.*)"]);

const guestProjectApiPattern =
  /^\/api\/projects\/[^/]+(?:$|\/(generate-scope|claim|guest-token|creation-complete|scope-items(?:\/.*)?|follow-up-questions(?:\/.*)?|photos(?:\/.*)?|mockups(?:\/.*)?)$)/;

function isGuestAccessibleProjectApi(request: NextRequest) {
  return guestProjectApiPattern.test(request.nextUrl.pathname);
}

function isServerActionRequest(request: NextRequest) {
  return (
    request.method === "POST" &&
    (request.headers.has("Next-Action") || request.headers.has("next-action"))
  );
}

function shouldProxyClerkFrontendApi(url: URL) {
  return (
    url.hostname === "scopebuddy.ai" ||
    url.hostname === "www.scopebuddy.ai" ||
    url.hostname === "myscopemate.ai" ||
    url.hostname === "www.myscopemate.ai" ||
    url.hostname.endsWith(".vercel.app")
  );
}

function isReviewRoute(request: NextRequest) {
  const { pathname } = request.nextUrl;
  return pathname.startsWith("/review/") || pathname.startsWith("/api/review/");
}

/**
 * Gives each browser that opens a share link a random viewer id, on the
 * request too so this same request already sees it. Share-link review rows
 * are tied to it, so reloading the link never creates another row.
 */
function withReviewViewerCookie(request: NextRequest) {
  if (request.cookies.has(REVIEW_VIEWER_COOKIE)) return null;
  if (isLinkPreviewBot(request.headers.get("user-agent"))) return null;

  const viewerKey = crypto.randomUUID();
  request.cookies.set(REVIEW_VIEWER_COOKIE, viewerKey);
  const response = NextResponse.next({ request: { headers: request.headers } });
  response.cookies.set(REVIEW_VIEWER_COOKIE, viewerKey, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: REVIEW_VIEWER_COOKIE_MAX_AGE_SECONDS,
  });
  return response;
}

export default clerkMiddleware(
  async (auth, request) => {
    if (isReviewRoute(request)) {
      return withReviewViewerCookie(request) ?? undefined;
    }

    if (
      isPublicRoute(request) ||
      isProjectDetailRoute(request) ||
      isGuestAccessibleProjectApi(request) ||
      isServerActionRequest(request)
    ) {
      return;
    }

    if (isAdminPanelRoute(request)) {
      const { userId: authUserId } = await auth();
      const userId =
        authUserId ?? (await resolveClerkUserIdFromRequest(request));
      if (!userId) {
        const signInUrl = new URL("/sign-in", request.url);
        signInUrl.searchParams.set(
          "redirect_url",
          `${request.nextUrl.pathname}${request.nextUrl.search}`
        );
        return NextResponse.redirect(signInUrl);
      }

      const requestHeaders = new Headers(request.headers);
      requestHeaders.set(
        "x-adminpanel-path",
        `${request.nextUrl.pathname}${request.nextUrl.search}`
      );

      return NextResponse.next({
        request: { headers: requestHeaders },
      });
    }

    if (request.nextUrl.pathname.startsWith("/api/")) {
      // Route handlers authenticate with auth() directly. Proxy auth()
      // does not reliably see Clerk sessions for API requests on scopebuddy.ai.
      return;
    }

    const { userId: authUserId, redirectToSignIn } = await auth();
    const userId =
      authUserId ?? (await resolveClerkUserIdFromRequest(request));
    if (!userId) {
      return redirectToSignIn();
    }
  },
  {
    frontendApiProxy: {
      enabled: shouldProxyClerkFrontendApi,
    },
  },
);

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
    "/__clerk/(.*)",
  ],
};
