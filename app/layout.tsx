import type { Metadata } from "next";
import { ClerkProvider } from "@clerk/nextjs";
import { Manrope } from "next/font/google";
import { Toaster } from "sonner";
import { SmoothNavigation } from "@/components/navigation/smooth-navigation";
import { FeedbackButton } from "@/components/feedback/feedback-button";
import { getClerkAppearance } from "@/lib/clerk/appearance";
import { clerkLocalization } from "@/lib/clerk/localization";
import "./globals.css";

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
});

const appUrl = (() => {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/$/, "");
  return configured || "http://localhost:3000";
})();

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: "ScopeBuddy — Contractor-ready scopes for every project",
  description:
    "ScopeBuddy turns messy project ideas into contractor-ready scopes. One product for homeowners and contractors to start every project on the same page.",
  openGraph: {
    title: "ScopeBuddy — Contractor-ready scopes for every project",
    description:
      "ScopeBuddy turns messy project ideas into contractor-ready scopes. One product for homeowners and contractors to start every project on the same page.",
    siteName: "ScopeBuddy",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "ScopeBuddy — Contractor-ready scopes for every project",
    description:
      "ScopeBuddy turns messy project ideas into contractor-ready scopes. One product for homeowners and contractors to start every project on the same page.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <ClerkProvider
      appearance={{
        ...getClerkAppearance(),
        captcha: {
          theme: "light",
          size: "flexible",
        },
      }}
      localization={clerkLocalization}
      afterSignOutUrl="/"
    >
      <html lang="en" className={manrope.variable}>
        <body className="min-h-screen bg-[var(--background)] text-neutral-900 antialiased">
          {children}
          <SmoothNavigation />
          <FeedbackButton />
          <Toaster position="top-right" richColors />
        </body>
      </html>
    </ClerkProvider>
  );
}
