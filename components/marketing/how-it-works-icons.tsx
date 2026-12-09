import { Lightbulb, MessageCircle, Share2, Sparkles } from "lucide-react";

const iconClassName = "h-4 w-4";

export const howItWorksIcons = [
  <MessageCircle key="describe" className={iconClassName} fill="currentColor" aria-hidden />,
  <Sparkles key="scope" className={iconClassName} fill="currentColor" aria-hidden />,
  <Share2 key="share" className={iconClassName} fill="currentColor" aria-hidden />,
  <Lightbulb key="compare" className={iconClassName} fill="currentColor" aria-hidden />,
] as const;
