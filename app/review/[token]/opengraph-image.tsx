import { ImageResponse } from "next/og";
import { SHARE_CARD_SIZE, ShareCard, shareCardFonts } from "@/lib/og/share-card";
import { getShareLinkPreview } from "@/lib/share/link-preview";

export const runtime = "nodejs";
export const alt = "Project scope on ScopeBuddy";
export const size = SHARE_CARD_SIZE;
export const contentType = "image/png";

export default async function ReviewLinkImage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const preview = await getShareLinkPreview(token);

  return new ImageResponse(
    preview ? (
      <ShareCard
        headline={preview.title}
        subline={
          preview.location
            ? `${preview.location} · Review the scope on ScopeBuddy`
            : "Review the scope on ScopeBuddy"
        }
        project={preview}
      />
    ) : (
      <ShareCard
        headline="Turn messy project ideas into contractor-ready scopes."
        subline="One scope for homeowners and contractors."
      />
    ),
    { ...size, fonts: await shareCardFonts() }
  );
}
