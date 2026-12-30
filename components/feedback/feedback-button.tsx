"use client";

import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { usePathname } from "next/navigation";
import { useAuth } from "@clerk/nextjs";
import { ChevronRight, MessageSquare, Pencil } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { authenticatedFetch } from "@/lib/auth/authenticated-fetch-client";
import { cn } from "@/lib/utils";

type FeedbackType = "feedback" | "bug" | "suggestion";

const TYPE_OPTIONS: { value: FeedbackType; label: string }[] = [
  { value: "feedback", label: "Feedback" },
  { value: "bug", label: "Bug" },
  { value: "suggestion", label: "Feature suggestion" },
];

const typeRowClassName =
  "flex min-h-12 w-full items-center justify-between gap-3 px-4 text-left text-base font-medium text-neutral-900 transition-colors active:bg-neutral-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--ring)]";

/** Pages where the button would get in the way or the person is not in the app. */
const HIDDEN_PREFIXES = ["/sign-in", "/sign-up", "/adminpanel"];

/**
 * Floating feedback button, bottom right, for signed-in homeowners and
 * contractors. Sends the message to the team inbox through /api/feedback.
 */
export function FeedbackButton() {
  const { isLoaded, isSignedIn, getToken } = useAuth();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [type, setType] = useState<FeedbackType>("feedback");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  // Phones pick a type first, so the keyboard doesn't cover the choices.
  const [isPhone, setIsPhone] = useState(false);
  const [pickingType, setPickingType] = useState(false);
  const messageRef = useRef<HTMLTextAreaElement>(null);

  if (!isLoaded || !isSignedIn) return null;
  if (HIDDEN_PREFIXES.some((prefix) => pathname?.startsWith(prefix))) return null;

  function openDialog() {
    const phone = window.matchMedia("(max-width: 767px)").matches;
    setIsPhone(phone);
    // A message left unsent earlier opens where it was.
    setPickingType(phone && !message.trim());
    setOpen(true);
  }

  function pickType(next: FeedbackType) {
    // iOS only opens the keyboard when focus happens during the tap itself, so
    // the text area has to be on the page before this returns.
    flushSync(() => {
      setType(next);
      setPickingType(false);
    });
    messageRef.current?.focus();
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!message.trim() || sending) return;
    setSending(true);
    try {
      const response = await authenticatedFetch(getToken, "/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type, message, pageUrl: window.location.href }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.error ?? "Your feedback could not be sent.");
      }
      toast.success("Thanks! Your feedback was sent.");
      setMessage("");
      setType("feedback");
      setOpen(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Your feedback could not be sent.");
    } finally {
      setSending(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <button
        type="button"
        onClick={openDialog}
        aria-label="Send feedback"
        title="Send feedback"
        className="fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] right-5 z-40 flex h-12 w-12 items-center justify-center rounded-none border border-black bg-white text-neutral-900 transition-all duration-150 hover:shadow-[4px_4px_0_0_#000] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[2px_2px_0_0_#000] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
      >
        <MessageSquare className="h-5 w-5" />
      </button>
      <DialogContent
        className="focus:outline-none"
        onOpenAutoFocus={(event) => {
          if (!isPhone) return;
          event.preventDefault();
          (event.currentTarget as HTMLElement | null)?.focus();
        }}
      >
        <DialogHeader>
          <DialogTitle>Send feedback</DialogTitle>
          {/* Makes room for the keyboard while typing on a phone. */}
          <DialogDescription
            className={cn(isPhone && !pickingType && "sr-only")}
          >
            Found a bug or have an idea? It goes straight to the ScopeBuddy team.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          {!isPhone ? (
            <div className="space-y-2">
              <Label htmlFor="feedback-type">Type</Label>
              <Select value={type} onValueChange={(value) => setType(value as FeedbackType)}>
                <SelectTrigger id="feedback-type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TYPE_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ) : pickingType ? (
            <div
              role="group"
              aria-label="Type"
              className="divide-y divide-[var(--blueprint-line)] border border-black"
            >
              {TYPE_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  className={typeRowClassName}
                  onClick={() => pickType(option.value)}
                >
                  {option.label}
                  <ChevronRight className="h-4 w-4 shrink-0" aria-hidden />
                </button>
              ))}
            </div>
          ) : (
            <button
              type="button"
              className={cn(typeRowClassName, "bg-neutral-100")}
              onClick={() => setPickingType(true)}
            >
              {TYPE_OPTIONS.find((option) => option.value === type)?.label}
              <span className="sr-only">, change type</span>
              <Pencil className="h-4 w-4 shrink-0" aria-hidden />
            </button>
          )}
          {pickingType ? null : (
            <>
              <div className="space-y-2">
                <Label
                  htmlFor="feedback-message"
                  className={cn(isPhone && "sr-only")}
                >
                  Message
                </Label>
                <Textarea
                  ref={messageRef}
                  id="feedback-message"
                  className={cn(isPhone && "min-h-28")}
                  value={message}
                  onChange={(event) => setMessage(event.target.value)}
                  placeholder={
                    type === "bug"
                      ? "What happened, and what did you expect?"
                      : "Tell us what you think."
                  }
                  maxLength={5000}
                  autoFocus={!isPhone}
                />
              </div>
              <div className="flex justify-end gap-3">
                <Button type="button" variant="secondary" onClick={() => setOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={!message.trim() || sending}>
                  {sending ? "Sending..." : "Send"}
                </Button>
              </div>
            </>
          )}
        </form>
      </DialogContent>
    </Dialog>
  );
}
