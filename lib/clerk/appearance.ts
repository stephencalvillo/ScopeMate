import { isGoogleAuthEnabled } from "@/lib/clerk/google-auth-enabled";

export const clerkAppearance = {
  variables: {
    colorPrimary: "#171717",
    colorText: "#171717",
    colorTextSecondary: "#6b6b6b",
    colorBackground: "#ffffff",
    colorInputBackground: "#ffffff",
    colorInputText: "#171717",
    borderRadius: "0px",
    fontFamily: "var(--font-manrope), ui-sans-serif, system-ui, sans-serif",
  },
  elements: {
    cardBox: "rounded-none! border! border-black! shadow-[8px_8px_0_0_#000]!",
    card: "rounded-none! shadow-none! border-0!",
    footer: "rounded-none! bg-white!",
    headerTitle:
      "font-[family-name:var(--font-manrope)] font-bold tracking-tight",
    formFieldInput:
      "rounded-none! shadow-[0_0_0_1px_#a3a3a3]! focus:shadow-[0_0_0_1px_#000]!",
    formFieldLabel: "font-bold",
    formButtonPrimary:
      "rounded-none! border! border-black! bg-[#1f4fd1]! hover:bg-[#1a43b3]! text-white normal-case text-sm font-bold! shadow-none! hover:shadow-[4px_4px_0_0_#000]!",
    socialButtonsBlockButton: "rounded-none! shadow-[0_0_0_1px_#000]!",
    footerActionLink: "font-bold text-black underline-offset-4 hover:underline",
  },
};

export function getClerkAppearance() {
  if (isGoogleAuthEnabled()) {
    return clerkAppearance;
  }

  return {
    ...clerkAppearance,
    elements: {
      ...clerkAppearance.elements,
      socialButtonsRoot: "hidden !important",
      socialButtonsBlockButton: "hidden !important",
      socialButtonsIconButton: "hidden !important",
      dividerRow: "hidden !important",
      dividerLine: "hidden !important",
      dividerText: "hidden !important",
    },
  };
}
