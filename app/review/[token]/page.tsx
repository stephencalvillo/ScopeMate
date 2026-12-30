import { Suspense } from "react";
import type { Metadata } from "next";
import { auth } from "@clerk/nextjs/server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { ContractorShell } from "@/components/contractor/contractor-shell";
import { PublicShell } from "@/components/layout/public-shell";
import { ContractorReviewPage } from "@/components/review/contractor-review-page";
import { HomeownerReviewRedirect } from "@/components/review/homeowner-review-redirect";
import { resolveClerkUserIdFromHeaders } from "@/lib/auth/clerk";
import { getInvitationByToken } from "@/lib/contractor/invitations";
import { getHomeownerReviewRedirect } from "@/lib/contractor/review-homeowner-redirect";
import { loadReviewPayload } from "@/lib/contractor/review-payload";
import { getShareLinkPreview } from "@/lib/share/link-preview";

async function reviewPageRequest() {
  const headersList = await headers();
  const host =
    headersList.get("x-forwarded-host") ?? headersList.get("host") ?? "";
  const proto = headersList.get("x-forwarded-proto") ?? "https";
  const cookie = headersList.get("cookie");

  if (!host || !cookie) {
    return undefined;
  }

  return new Request(`${proto}://${host}/`, {
    headers: { cookie },
  });
}

/**
 * The review, when the signed-in visitor is the contractor on it. Loading it
 * here means the page opens ready instead of showing a loading state first.
 */
async function loadReviewForContractor(token: string) {
  const { userId: authUserId } = await auth();
  const userId = authUserId ?? (await resolveClerkUserIdFromHeaders());
  if (!userId) {
    return null;
  }

  try {
    const request = await reviewPageRequest();
    const invitation = await getInvitationByToken(token, request);
    if (invitation.contractor_user_id !== userId) return null;
    const payload = await loadReviewPayload(token, request);
    return { payload: payload.can_edit ? payload : null };
  } catch {
    return null;
  }
}

// Link previews (iMessage, Slack, email) show the project's name and city.
export async function generateMetadata({
  params,
}: {
  params: Promise<{ token: string }>;
}): Promise<Metadata> {
  const { token } = await params;
  const preview = await getShareLinkPreview(token);
  if (!preview) return {};

  const title = `${preview.title} — ScopeBuddy`;
  const description = preview.location
    ? `Review the scope for ${preview.title} in ${preview.location} on ScopeBuddy.`
    : `Review the scope for ${preview.title} on ScopeBuddy.`;

  return {
    title,
    description,
    openGraph: { title, description, siteName: "ScopeBuddy", type: "website" },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function ReviewPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ as?: string }>;
}) {
  const { token } = await params;
  const { as } = await searchParams;

  const contractorReview = await loadReviewForContractor(token);
  if (contractorReview) {
    return (
      <ContractorShell>
        <Suspense fallback={null}>
          <ContractorReviewPage
            token={token}
            initialPayload={contractorReview.payload}
          />
        </Suspense>
      </ContractorShell>
    );
  }

  if (as !== "contractor") {
    const homeownerRedirect = await getHomeownerReviewRedirect(token);
    if (homeownerRedirect) {
      redirect(homeownerRedirect);
    }
  }

  return (
    <PublicShell
      subtitle="Contractor review"
      logoHref="/contractors"
      learnMoreHref="/contractors"
    >
      <Suspense fallback={null}>
        <HomeownerReviewRedirect token={token} />
        <ContractorReviewPage token={token} />
      </Suspense>
    </PublicShell>
  );
}
