import { ImageResponse } from "next/og";
import { SHARE_CARD_SIZE, ShareCard, shareCardFonts } from "@/lib/og/share-card";

export const alt = "ScopeBuddy — Contractor-ready scopes for every project";
export const size = SHARE_CARD_SIZE;
export const contentType = "image/png";

export default async function OpengraphImage() {
  return new ImageResponse(
    (
      <ShareCard
        headline="Turn messy project ideas into contractor-ready scopes."
        subline="One scope for homeowners and contractors."
      />
    ),
    { ...size, fonts: await shareCardFonts() }
  );
}
