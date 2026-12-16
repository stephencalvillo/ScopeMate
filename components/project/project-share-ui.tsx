"use client";

import {
  createContext,
  Suspense,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";
import { createPortal } from "react-dom";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@clerk/nextjs";
import { ArrowLeft, Link2 } from "lucide-react";
import Link from "next/link";
import { ContractorProjectAccountDialog } from "@/components/project/contractor-project-account-dialog";
import { HomeownerAccountCreateDialog } from "@/components/project/homeowner-account-create-dialog";
import { ShareLinkDialog } from "@/components/project/share-link-dialog-content";
import { SectionSurface } from "@/components/layout/page-section";
import { Button } from "@/components/ui/button";
import { formatProjectLocation } from "@/lib/location/parse";
import { getProjectShareCopy } from "@/lib/project/share-copy";
import { claimGuestProjectClient } from "@/lib/project/claim-guest-project-client";
import {
  clearPendingShareDialog,
  persistPendingShareDialog,
  readPendingShareDialog,
} from "@/lib/project/share-return-onboarding";
import { resolveProjectDetailPath } from "@/lib/project/project-detail-path";
import { cn, mobileFullWidthCtaClassName } from "@/lib/utils";
import type { Project } from "@/types";

type DockMode = "header" | "float" | "inline";
type DockAnimation = "float" | "inline" | null;

type ProjectShareContextValue = {
  mode: DockMode;
  animation: DockAnimation;
  shareSectionTitle: string;
  shareDescription: string;
  isGuestProject: boolean;
  openShareDialog: () => void;
  openSaveProjectDialog: () => void;
  headerSentinelRef: (node: HTMLDivElement | null) => void;
  setSectionInView: (inView: boolean) => void;
  setSectionObserved: () => void;
};

const ProjectShareContext = createContext<ProjectShareContextValue | null>(null);

function useProjectShare() {
  const context = useContext(ProjectShareContext);
  if (!context) {
    throw new Error("useProjectShare must be used within ProjectShareProvider");
  }
  return context;
}

export function ShareLinkTriggerButton({
  onClick,
  className,
}: {
  onClick: () => void;
  className?: string;
}) {
  return (
    <Button type="button" onClick={onClick} className={className}>
      <Link2 className="h-4 w-4" aria-hidden />
      Create share link
    </Button>
  );
}

function ShareProjectTriggerButton({
  onClick,
  className,
}: {
  onClick: () => void;
  className?: string;
}) {
  return (
    <Button type="button" onClick={onClick} className={className}>
      Share project
    </Button>
  );
}

function SaveProjectTriggerButton({
  onClick,
  className,
}: {
  onClick: () => void;
  className?: string;
}) {
  return (
    <Button type="button" variant="secondary" onClick={onClick} className={className}>
      Save project
    </Button>
  );
}

export function ProjectShareSaveDraftButton({
  className,
}: {
  className?: string;
}) {
  const { openSaveProjectDialog } = useProjectShare();

  return (
    <Button
      type="button"
      variant="secondary"
      onClick={openSaveProjectDialog}
      className={className}
    >
      Save draft
    </Button>
  );
}

function ProjectSharePrimaryActions({
  onShare,
  onSave,
  isGuestProject,
  className,
  fullWidthOnMobile = true,
}: {
  onShare: () => void;
  onSave: () => void;
  isGuestProject: boolean;
  className?: string;
  fullWidthOnMobile?: boolean;
}) {
  const buttonClassName = fullWidthOnMobile ? mobileFullWidthCtaClassName : undefined;

  if (!isGuestProject) {
    return (
      <ShareProjectTriggerButton
        onClick={onShare}
        className={cn(buttonClassName, className)}
      />
    );
  }

  return (
    <div className={cn("flex flex-col gap-2 sm:flex-row sm:items-center", className)}>
      <ShareLinkTriggerButton onClick={onShare} className={buttonClassName} />
      <SaveProjectTriggerButton onClick={onSave} className={buttonClassName} />
    </div>
  );
}

function ProjectShareReturnHandler({
  onCompleteShareReturn,
}: {
  onCompleteShareReturn: () => Promise<void>;
}) {
  const searchParams = useSearchParams();
  const { isLoaded, isSignedIn } = useAuth();
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    if (searchParams.get("share") !== "1") return;
    if (!isLoaded || !isSignedIn) return;

    started.current = true;

    void onCompleteShareReturn().catch((error) => {
      started.current = false;
      console.error(error);
    });
  }, [isLoaded, isSignedIn, onCompleteShareReturn, searchParams]);

  return null;
}

function ProjectSharePendingHandler({
  projectId,
  onOpenShareLink,
}: {
  projectId: string;
  onOpenShareLink: () => void;
}) {
  const { isLoaded, isSignedIn } = useAuth();
  const opened = useRef(false);

  useEffect(() => {
    if (opened.current) return;
    if (!isLoaded || !isSignedIn) return;
    if (!readPendingShareDialog(projectId)) return;

    opened.current = true;
    clearPendingShareDialog();
    onOpenShareLink();
  }, [isLoaded, isSignedIn, onOpenShareLink, projectId]);

  return null;
}

export function ProjectShareProvider({
  project,
  onActivityChange,
  children,
}: {
  project: Project;
  onActivityChange?: () => void;
  children: ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const { isLoaded, isSignedIn, getToken } = useAuth();
  const isGuestProject = project.homeowner_id === null;
  const isContractorProject = project.creator_role === "contractor";
  const shareCopy = getProjectShareCopy(isContractorProject);
  const headerObserverRef = useRef<IntersectionObserver | null>(null);
  const [headerInView, setHeaderInView] = useState(true);
  const [headerObserved, setHeaderObserved] = useState(false);
  const [sectionInView, setSectionInView] = useState(false);
  const [sectionObserved, setSectionObserved] = useState(false);
  const [accountDialogOpen, setAccountDialogOpen] = useState(false);
  const [accountDialogShareIntent, setAccountDialogShareIntent] = useState(true);
  const [shareDialogOpen, setShareDialogOpen] = useState(false);
  const [shareError, setShareError] = useState<string | null>(null);
  const [isClaimingProject, setIsClaimingProject] = useState(false);
  const [animation, setAnimation] = useState<DockAnimation>(null);

  const hasObserved = headerObserved || sectionObserved;
  const mode: DockMode = isGuestProject
    ? sectionInView
      ? "inline"
      : hasObserved && !headerInView
        ? "float"
        : "header"
    : "header";

  const showStickyBar = !isGuestProject && headerObserved && !headerInView;

  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty(
      "--project-bar-height",
      showStickyBar ? "3.5rem" : "0px"
    );
    return () => {
      root.style.removeProperty("--project-bar-height");
    };
  }, [showStickyBar]);

  const claimProject = useCallback(async () => {
    setIsClaimingProject(true);
    try {
      await claimGuestProjectClient(project.id, getToken);
    } finally {
      setIsClaimingProject(false);
    }
  }, [getToken, project.id]);

  const cleanShareReturnUrl = useCallback(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    if (
      !params.has("share") &&
      !params.has("claim") &&
      !params.has("guest_token")
    ) {
      return;
    }
    router.replace(resolveProjectDetailPath(pathname, project.id), {
      scroll: false,
    });
  }, [pathname, project.id, router]);

  const openAccountDialog = useCallback((shareIntent: boolean) => {
    setAccountDialogShareIntent(shareIntent);
    setAccountDialogOpen(true);
  }, []);

  const openShareLinkDialog = useCallback(() => {
    setShareDialogOpen(true);
  }, []);

  const finishGuestShareOnboarding = useCallback(() => {
    persistPendingShareDialog(project.id);
    cleanShareReturnUrl();
    openShareLinkDialog();
  }, [cleanShareReturnUrl, openShareLinkDialog, project.id]);

  const completeShareReturn = useCallback(async () => {
    setShareError(null);

    if (isGuestProject) {
      await claimProject();
      finishGuestShareOnboarding();
      router.refresh();
      return;
    }

    cleanShareReturnUrl();
    openShareLinkDialog();
  }, [
    claimProject,
    cleanShareReturnUrl,
    finishGuestShareOnboarding,
    isGuestProject,
    openShareLinkDialog,
    router,
  ]);

  const openShareDialog = useCallback(async () => {
    setShareError(null);

    if (isGuestProject) {
      if (!isLoaded || !isSignedIn) {
        if (!isLoaded) return;
        openAccountDialog(true);
        return;
      }

      await claimProject();
      finishGuestShareOnboarding();
      router.refresh();
      return;
    }

    cleanShareReturnUrl();
    openShareLinkDialog();
  }, [
    claimProject,
    cleanShareReturnUrl,
    finishGuestShareOnboarding,
    isGuestProject,
    isLoaded,
    isSignedIn,
    openAccountDialog,
    openShareLinkDialog,
    router,
  ]);

  const openSaveProjectDialog = useCallback(async () => {
    setShareError(null);

    if (isGuestProject) {
      if (!isLoaded || !isSignedIn) {
        if (!isLoaded) return;
        openAccountDialog(false);
        return;
      }

      await claimProject();
      cleanShareReturnUrl();
      router.refresh();
      return;
    }
  }, [
    claimProject,
    cleanShareReturnUrl,
    isGuestProject,
    isLoaded,
    isSignedIn,
    openAccountDialog,
    router,
  ]);

  const handleAccountReady = useCallback(async () => {
    if (isGuestProject) {
      await claimProject();
      if (accountDialogShareIntent) {
        finishGuestShareOnboarding();
      } else {
        cleanShareReturnUrl();
      }
      router.refresh();
      return;
    }

    openShareLinkDialog();
  }, [
    accountDialogShareIntent,
    claimProject,
    cleanShareReturnUrl,
    finishGuestShareOnboarding,
    isGuestProject,
    openShareLinkDialog,
    router,
  ]);

  const completeShareReturnRef = useCallback((): Promise<void> => {
    return completeShareReturn().catch((error) => {
      setShareError(
        error instanceof Error
          ? error.message
          : "Could not open the share link."
      );
      throw error;
    });
  }, [completeShareReturn]);

  const openSaveProjectDialogRef = useCallback(() => {
    return openSaveProjectDialog().catch((error) => {
      setShareError(
        error instanceof Error
          ? error.message
          : "Could not save this project."
      );
      throw error;
    });
  }, [openSaveProjectDialog]);

  const openShareDialogRef = useCallback(() => {
    return openShareDialog().catch((error) => {
      setShareError(
        error instanceof Error
          ? error.message
          : "Could not open the share link."
      );
      throw error;
    });
  }, [openShareDialog]);

  const headerSentinelRef = useCallback((node: HTMLDivElement | null) => {
    headerObserverRef.current?.disconnect();
    headerObserverRef.current = null;

    if (!node) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        setHeaderObserved(true);
        setHeaderInView(entry.isIntersecting);
      },
      { threshold: 0, rootMargin: "-64px 0px -8px 0px" }
    );

    observer.observe(node);
    headerObserverRef.current = observer;
  }, []);

  useEffect(() => {
    return () => headerObserverRef.current?.disconnect();
  }, []);

  useEffect(() => {
    if (!hasObserved) return;

    setAnimation(null);

    let innerFrame = 0;
    const outerFrame = requestAnimationFrame(() => {
      innerFrame = requestAnimationFrame(() => {
        if (mode === "float") setAnimation("float");
        if (mode === "inline") setAnimation("inline");
      });
    });

    return () => {
      cancelAnimationFrame(outerFrame);
      cancelAnimationFrame(innerFrame);
    };
  }, [hasObserved, mode]);

  const markSectionObserved = useCallback(() => {
    setSectionObserved(true);
  }, []);

  return (
    <ProjectShareContext.Provider
      value={{
        mode,
        animation,
        shareSectionTitle: shareCopy.sectionTitle,
        shareDescription: shareCopy.description,
        isGuestProject,
        openShareDialog: openShareDialogRef,
        openSaveProjectDialog: openSaveProjectDialogRef,
        headerSentinelRef,
        setSectionInView,
        setSectionObserved: markSectionObserved,
      }}
    >
      {shareError ? (
        <div className="rounded-none border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {shareError}
        </div>
      ) : null}

      {isClaimingProject ? (
        <div className="rounded-none border border-neutral-200 bg-white px-4 py-3 text-sm text-neutral-900">
          Saving this project to your account...
        </div>
      ) : null}

      {children}

      <Suspense fallback={null}>
        <ProjectShareReturnHandler onCompleteShareReturn={completeShareReturnRef} />
        <ProjectSharePendingHandler
          projectId={project.id}
          onOpenShareLink={openShareLinkDialog}
        />
      </Suspense>

      {!isGuestProject ? (
        <ProjectStickyBar
          visible={showStickyBar}
          title={project.title}
          location={formatProjectLocation(project)}
          backHref={isContractorProject ? "/contractor" : "/projects"}
          onShare={openShareDialogRef}
        />
      ) : null}

      {mode === "float" && isGuestProject ? (
        <div
          className={cn(
            "fixed inset-x-0 bottom-4 z-40 px-[var(--page-padding-x)]",
            animation === "float" && "share-dock-float-enter"
          )}
        >
          <div className="mx-auto max-w-7xl drop-shadow-[6px_6px_0_#000]">
            <SectionSurface className="bg-white/95 backdrop-blur-sm">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 space-y-1">
                  <p className="font-display text-lg text-neutral-900">
                    {shareCopy.sectionTitle}
                  </p>
                  <p className="text-sm text-neutral-900">
                    {shareCopy.description}
                  </p>
                </div>
                <ProjectSharePrimaryActions
                  onShare={openShareDialogRef}
                  onSave={openSaveProjectDialogRef}
                  isGuestProject={isGuestProject}
                />
              </div>
            </SectionSurface>
          </div>
        </div>
      ) : null}

      {isContractorProject ? (
        <ContractorProjectAccountDialog
          projectId={project.id}
          open={accountDialogOpen}
          onOpenChange={setAccountDialogOpen}
          shareOnComplete={accountDialogShareIntent}
          onAccountReady={() => {
            void handleAccountReady();
          }}
        />
      ) : (
        <HomeownerAccountCreateDialog
          projectId={project.id}
          open={accountDialogOpen}
          onOpenChange={setAccountDialogOpen}
          shareOnComplete={accountDialogShareIntent}
          onAccountReady={() => {
            void handleAccountReady();
          }}
        />
      )}

      <ShareLinkDialog
        project={project}
        open={shareDialogOpen}
        autoCreate
        onOpenChange={(open) => {
          setShareDialogOpen(open);
          if (!open) onActivityChange?.();
        }}
      />
    </ProjectShareContext.Provider>
  );
}

function ProjectStickyBar({
  visible,
  title,
  location,
  backHref,
  onShare,
}: {
  visible: boolean;
  title: string;
  location: string;
  backHref: "/projects" | "/contractor";
  onShare: () => void;
}) {
  const [slot, setSlot] = useState<HTMLElement | null>(null);

  useEffect(() => {
    setSlot(document.getElementById("app-subnav-slot"));
  }, []);

  const bar = (
    <div
      className={cn(
        // pb-2 leaves room below the bar for its shadow inside the clip.
        "pointer-events-none inset-x-0 overflow-hidden pb-2",
        // Inside the sticky header it moves with it; elsewhere pin under it.
        slot ? "absolute top-0" : "fixed top-16 z-30"
      )}
      aria-hidden={!visible}
      inert={!visible}
    >
      <div
        className={cn(
          "relative border-b border-[var(--blueprint-line)] bg-white transition-transform duration-300 ease-out motion-reduce:transition-none",
          visible ? "pointer-events-auto translate-y-0" : "-translate-y-full"
        )}
      >
        {/* Hard black shadow, only between the page's side rails. */}
        <div
          aria-hidden
          className={cn(
            "project-bar-shadow absolute top-full h-1 bg-black transition-opacity duration-300 motion-reduce:transition-none",
            visible ? "opacity-100" : "opacity-0"
          )}
        />
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-4 px-[var(--page-padding-x)]">
          <div className="flex min-w-0 items-center gap-2">
            <Link
              href={backHref}
              aria-label="Back to your projects"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center border border-transparent text-neutral-900 transition-colors hover:border-black hover:bg-neutral-100 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-black"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden />
            </Link>
            <p className="min-w-0 truncate text-sm text-neutral-900">
            <span className="font-semibold">{title}</span>
            {location ? (
              <>
                <span aria-hidden className="mx-2">
                  {"\u00b7"}
                </span>
                <span>{location}</span>
              </>
            ) : null}
            </p>
          </div>
          <ShareProjectTriggerButton
            onClick={onShare}
            className="h-9 shrink-0 px-4"
          />
        </div>
      </div>
    </div>
  );

  return slot ? createPortal(bar, slot) : bar;
}

export function ProjectShareHeaderRow({ children }: { children: ReactNode }) {
  const { headerSentinelRef } = useProjectShare();

  return (
    <div
      ref={headerSentinelRef}
      className="flex flex-wrap items-start justify-between gap-4"
    >
      {children}
    </div>
  );
}

export function ProjectShareHeaderActions({
  children,
}: {
  children?: ReactNode;
}) {
  const { mode, openShareDialog, openSaveProjectDialog, isGuestProject } =
    useProjectShare();

  return (
    <div className="flex items-center gap-2">
      {mode === "header" ? (
        <ProjectSharePrimaryActions
          onShare={openShareDialog}
          onSave={openSaveProjectDialog}
          isGuestProject={isGuestProject}
          fullWidthOnMobile={false}
        />
      ) : null}
      {children}
    </div>
  );
}

export function ProjectShareInlineDock() {
  const { mode, animation, openShareDialog, openSaveProjectDialog, isGuestProject } =
    useProjectShare();

  if (mode !== "inline") return null;

  return (
    <div className={cn(animation === "inline" && "share-dock-inline-enter")}>
      <ProjectSharePrimaryActions
        onShare={openShareDialog}
        onSave={openSaveProjectDialog}
        isGuestProject={isGuestProject}
      />
    </div>
  );
}

export function ProjectShareLastStepActions() {
  const { openShareDialog, openSaveProjectDialog, isGuestProject } =
    useProjectShare();
  const buttonClassName = cn("px-4", mobileFullWidthCtaClassName);

  if (!isGuestProject) {
    return (
      <ShareLinkTriggerButton
        onClick={openShareDialog}
        className={buttonClassName}
      />
    );
  }

  return (
    <div className="flex w-full flex-col gap-2 sm:flex-row sm:items-center sm:justify-start">
      <ShareLinkTriggerButton onClick={openShareDialog} className={buttonClassName} />
      <SaveProjectTriggerButton
        onClick={openSaveProjectDialog}
        className={buttonClassName}
      />
    </div>
  );
}

export function useProjectShareCopy() {
  const { shareSectionTitle, shareDescription } = useProjectShare();
  return { shareSectionTitle, shareDescription };
}

export function useProjectShareDialog() {
  const { openShareDialog } = useProjectShare();
  return { openShareDialog };
}

export function useProjectShareSectionVisibility(
  sentinelRef: RefObject<HTMLDivElement | null>
) {
  const { setSectionInView, setSectionObserved } = useProjectShare();

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        setSectionObserved();
        setSectionInView(entry.isIntersecting);
      },
      { threshold: 0, rootMargin: "0px 0px -8px 0px" }
    );

    observer.observe(sentinel);
    return () => {
      observer.disconnect();
      setSectionInView(false);
    };
  }, [sentinelRef, setSectionInView, setSectionObserved]);
}
