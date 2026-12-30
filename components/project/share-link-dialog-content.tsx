"use client";

import { useEffect, useRef, useState } from "react";
import { useAuth } from "@clerk/nextjs";
import { Check, Link2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { buildShareUrl } from "@/lib/contractor/urls";
import { authenticatedFetch } from "@/lib/auth/authenticated-fetch-client";
import { useSignedInFetch } from "@/lib/auth/use-signed-in-fetch";
import { getProjectShareCopy } from "@/lib/project/share-copy";
import type { Project } from "@/types";

type Notice = { text: string; isError?: boolean };
type LinkAction = "regenerate" | "turnOff";

const LINK_ACTIONS: Record<
  LinkAction,
  { label: string; question: string; confirmLabel: string }
> = {
  regenerate: {
    label: "Regenerate link",
    question:
      "Replace this link with a new one? The current link will stop working for anyone who has it. Links you've emailed will keep working.",
    confirmLabel: "Regenerate link",
  },
  turnOff: {
    label: "Turn off link",
    question:
      "Turn off this link? It will stop working for anyone who has it. Links you've emailed will keep working.",
    confirmLabel: "Turn off link",
  },
};

const quietLinkClassName =
  "text-sm text-neutral-900 underline underline-offset-4 decoration-1 hover:decoration-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] disabled:opacity-50";

function NoticeText({ notice }: { notice: Notice | null }) {
  if (!notice) return null;

  return notice.isError ? (
    <p role="alert" className="text-sm text-red-600">
      {notice.text}
    </p>
  ) : (
    <p
      role="status"
      className="flex items-start gap-2 text-sm font-semibold text-emerald-700"
    >
      <Check className="mt-[3px] h-4 w-4 shrink-0" aria-hidden />
      <span className="min-w-0 break-words">{notice.text}</span>
    </p>
  );
}

function ShareLinkDialogContent({
  project,
  shareUrl,
  hadLink,
  onShareUrlChange,
  autoCreate,
}: {
  project: Project;
  shareUrl: string | null;
  /** The project has had a link before, even if it is off now. */
  hadLink: boolean;
  onShareUrlChange: (url: string | null) => void;
  /** Create the project's first link as soon as the window opens. */
  autoCreate: boolean;
}) {
  const { getToken } = useAuth();
  const signedInFetch = useSignedInFetch();
  const [email, setEmail] = useState("");
  const [sendingEmail, setSendingEmail] = useState(false);
  const [emailNotice, setEmailNotice] = useState<Notice | null>(null);
  const [linkBusy, setLinkBusy] = useState(autoCreate);
  const [linkNotice, setLinkNotice] = useState<Notice | null>(null);
  const [confirming, setConfirming] = useState<LinkAction | null>(null);
  const [copied, setCopied] = useState(false);
  const autoCreateStarted = useRef(false);
  const shareCopy = getProjectShareCopy(project.creator_role === "contractor");

  /** Runs one link request; returns its data, or null after showing the error. */
  async function requestLinkChange(
    send: () => Promise<Response>,
    fallbackError: string
  ): Promise<{ share_url?: string } | null> {
    setLinkBusy(true);
    setLinkNotice(null);
    setCopied(false);

    try {
      const response = await send();
      const data = await response.json().catch(() => ({}));
      if (response.ok) return data;
      setLinkNotice({ text: data.error ?? fallbackError, isError: true });
    } catch {
      setLinkNotice({ text: fallbackError, isError: true });
    } finally {
      setLinkBusy(false);
    }
    return null;
  }

  async function createFirstLink() {
    const data = await requestLinkChange(
      () =>
        authenticatedFetch(getToken, `/api/projects/${project.id}/share`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({}),
        }),
      "Could not create the link."
    );
    if (data?.share_url) onShareUrlChange(data.share_url);
  }

  async function replaceLink(successText: string) {
    const data = await requestLinkChange(
      () =>
        signedInFetch(`/api/projects/${project.id}/share/regenerate`, {
          method: "POST",
        }),
      "Could not create a new link."
    );
    if (!data?.share_url) return;
    onShareUrlChange(data.share_url);
    setLinkNotice({ text: successText });
  }

  async function turnOffLink() {
    const data = await requestLinkChange(
      () =>
        signedInFetch(`/api/projects/${project.id}/share`, {
          method: "DELETE",
        }),
      "Could not turn off the link."
    );
    if (!data) return;
    onShareUrlChange(null);
    setLinkNotice({ text: "Link turned off." });
  }

  useEffect(() => {
    if (!autoCreate || autoCreateStarted.current) return;
    autoCreateStarted.current = true;
    void createFirstLink();
    // Runs once, when the window opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!copied) return;
    const timeoutId = window.setTimeout(() => setCopied(false), 2500);
    return () => window.clearTimeout(timeoutId);
  }, [copied]);

  async function copyLink() {
    if (!shareUrl) return;
    setLinkNotice(null);
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
    } catch {
      setLinkNotice({
        text: "Could not copy the link. Select it and copy it yourself.",
        isError: true,
      });
    }
  }

  async function sendEmail(event: React.FormEvent) {
    event.preventDefault();
    const recipient = email.trim();
    if (!recipient) return;

    setSendingEmail(true);
    setEmailNotice(null);

    try {
      const response = await signedInFetch(
        `/api/projects/${project.id}/share/send-email`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: recipient }),
        }
      );

      if (response.ok) {
        setEmailNotice({ text: `Personal review link sent to ${recipient}.` });
        setEmail("");
        return;
      }

      const data = await response.json().catch(() => ({}));
      setEmailNotice({
        text: data.error ?? "Could not send email.",
        isError: true,
      });
    } catch {
      setEmailNotice({ text: "Could not send email.", isError: true });
    } finally {
      setSendingEmail(false);
    }
  }

  function confirmAction() {
    const action = confirming;
    setConfirming(null);
    if (action === "regenerate") {
      void replaceLink("New link created. The old link no longer works.");
    } else if (action === "turnOff") {
      void turnOffLink();
    }
  }

  return (
    <div>
      <DialogHeader className="mb-0 pr-6">
        <DialogTitle>Share project</DialogTitle>
        <DialogDescription>{shareCopy.description}</DialogDescription>
      </DialogHeader>

      <form onSubmit={sendEmail} className="mt-6 space-y-2">
        <Label htmlFor="share-link-email" className="block">{shareCopy.emailLabel}</Label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input
            id="share-link-email"
            type="email"
            placeholder={shareCopy.emailPlaceholder}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
            disabled={sendingEmail}
          />
          <Button
            type="submit"
            className="shrink-0 sm:w-32"
            disabled={sendingEmail || !email.trim()}
          >
            {sendingEmail ? "Sending..." : "Send link"}
          </Button>
        </div>
        <NoticeText notice={emailNotice} />
      </form>

      <div className="mt-6 space-y-2">
        {shareUrl ? (
          <>
            <Label htmlFor="share-link-url" className="block">Or copy a link</Label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Input
                id="share-link-url"
                readOnly
                value={shareUrl}
                className="text-ellipsis"
              />
              <Button
                variant="outline"
                className="shrink-0 sm:w-32"
                onClick={copyLink}
                disabled={linkBusy}
              >
                {copied ? (
                  <>
                    <Check className="h-4 w-4 text-emerald-700" aria-hidden />
                    Copied
                  </>
                ) : (
                  "Copy link"
                )}
              </Button>
              <span role="status" className="sr-only">
                {copied ? "Link copied" : ""}
              </span>
            </div>
          </>
        ) : (
          <>
            <p className="text-sm font-semibold text-neutral-900">
              Or copy a link
            </p>
            <Button
              variant="outline"
              className="w-full sm:w-auto"
              onClick={() =>
                // A link that was turned off stays off: start a new one.
                void (hadLink
                  ? replaceLink("New link created.")
                  : createFirstLink())
              }
              disabled={linkBusy}
            >
              <Link2 className="h-4 w-4" aria-hidden />
              {linkBusy ? "Creating link..." : "Create a link"}
            </Button>
          </>
        )}
        <NoticeText notice={linkNotice} />
      </div>

      {shareUrl ? (
        confirming ? (
          <div className="mt-6 space-y-3 border-t border-[var(--border)] pt-4">
            <p className="text-sm text-neutral-900">
              {LINK_ACTIONS[confirming].question}
            </p>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="outline" onClick={confirmAction}>
                {LINK_ACTIONS[confirming].confirmLabel}
              </Button>
              <Button
                size="sm"
                variant="ghost"
                autoFocus
                onClick={() => setConfirming(null)}
              >
                Cancel
              </Button>
            </div>
          </div>
        ) : (
          <div className="mt-6 flex flex-wrap gap-x-6 gap-y-3 border-t border-[var(--border)] pt-4">
            {(["regenerate", "turnOff"] as const).map((action) => (
              <button
                key={action}
                type="button"
                className={quietLinkClassName}
                disabled={linkBusy}
                onClick={() => setConfirming(action)}
              >
                {LINK_ACTIONS[action].label}
              </button>
            ))}
          </div>
        )
      ) : null}
    </div>
  );
}

export function ShareLinkDialog({
  project,
  open,
  onOpenChange,
  autoCreate = false,
}: {
  project: Project;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  autoCreate?: boolean;
}) {
  // Changes made here outlive the window being closed, so a link that was
  // turned off isn't shown, or created again, the next time it opens.
  const [changed, setChanged] = useState<{ url: string | null } | null>(null);
  const shareUrl = changed
    ? changed.url
    : project.share_enabled && project.share_token
      ? buildShareUrl(project.share_token)
      : null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        onOpenAutoFocus={(event) => {
          // Don't pop up a phone's keyboard by focusing the email field.
          event.preventDefault();
          (event.currentTarget as HTMLElement).focus();
        }}
      >
        {open ? (
          <ShareLinkDialogContent
            project={project}
            shareUrl={shareUrl}
            hadLink={Boolean(changed || project.share_token)}
            onShareUrlChange={(url) => setChanged({ url })}
            autoCreate={autoCreate && !changed && !project.share_token}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
