"use client";

import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  ChevronLeft,
  ChevronRight,
  Loader2,
  MoreHorizontal,
  Trash2,
  X,
} from "lucide-react";
import {
  PageSection,
  SectionSurface,
  dividedSectionClassName,
} from "@/components/layout/page-section";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import type { SharedPhoto } from "@/lib/phase2/client";

const lightboxButtonClassName =
  "flex h-11 w-11 items-center justify-center rounded-none bg-white/10 text-white hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white disabled:opacity-60";

export function PhotoLightbox({
  photos,
  initialIndex,
  open,
  onClose,
  onRemovePhoto,
  removingPhotoId = null,
}: {
  photos: SharedPhoto[];
  initialIndex: number;
  open: boolean;
  onClose: () => void;
  onRemovePhoto?: (photo: SharedPhoto) => void;
  removingPhotoId?: string | null;
}) {
  const [index, setIndex] = useState(initialIndex);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (open) setIndex(initialIndex);
  }, [open, initialIndex]);

  const goPrev = useCallback(() => {
    setIndex((current) => (current > 0 ? current - 1 : photos.length - 1));
  }, [photos.length]);

  const goNext = useCallback(() => {
    setIndex((current) => (current < photos.length - 1 ? current + 1 : 0));
  }, [photos.length]);

  useEffect(() => {
    if (!open) return;

    function onKeyDown(event: KeyboardEvent) {
      // The photo menu handles its own keys, including Escape to close it.
      if (menuOpen || event.defaultPrevented) return;
      if (event.key === "Escape") onClose();
      if (event.key === "ArrowLeft") goPrev();
      if (event.key === "ArrowRight") goNext();
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, menuOpen, onClose, goPrev, goNext]);

  if (!open || photos.length === 0) return null;

  // Removing the last photo in the list can leave the index past the end.
  const safeIndex = Math.min(index, photos.length - 1);
  const photo = photos[safeIndex];
  const isRemoving = removingPhotoId === photo.id;

  // Portal to <body> so the viewer covers the whole window, including the
  // sticky header and footer, instead of being trapped inside a page section.
  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-neutral-950/90"
      role="dialog"
      aria-modal="true"
      aria-label="Photo viewer"
    >
      <div className="absolute right-4 top-4 z-10 flex gap-2">
        {onRemovePhoto ? (
          <DropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className={lightboxButtonClassName}
                disabled={Boolean(removingPhotoId)}
                aria-label={isRemoving ? "Removing photo" : "Photo options"}
              >
                {isRemoving ? (
                  <Loader2 className="h-5 w-5 animate-spin" aria-hidden />
                ) : (
                  <MoreHorizontal className="h-5 w-5" aria-hidden />
                )}
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="z-[110]">
              <DropdownMenuItem
                className="text-red-600"
                onSelect={() => onRemovePhoto(photo)}
              >
                <Trash2 className="h-4 w-4" aria-hidden />
                Remove photo
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ) : null}
        <button
          type="button"
          onClick={onClose}
          className={lightboxButtonClassName}
          aria-label="Close"
        >
          <X className="h-5 w-5" aria-hidden />
        </button>
      </div>

      {/* Phones: the photo gets the full width, with arrows in a bar below it.
          Larger screens: arrows sit on either side. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={photo.url}
        alt={photo.file_name}
        className="max-h-[calc(100dvh-10rem)] w-full rounded-none object-contain md:max-h-[80vh] md:w-auto md:max-w-[calc(100vw-10rem)]"
      />

      {photos.length > 1 ? (
        <>
          <button
            type="button"
            onClick={goPrev}
            className={cn(
              lightboxButtonClassName,
              "absolute bottom-4 left-4 md:bottom-auto"
            )}
            aria-label="Previous photo"
          >
            <ChevronLeft className="h-6 w-6" aria-hidden />
          </button>
          <button
            type="button"
            onClick={goNext}
            className={cn(
              lightboxButtonClassName,
              "absolute bottom-4 right-4 md:bottom-auto"
            )}
            aria-label="Next photo"
          >
            <ChevronRight className="h-6 w-6" aria-hidden />
          </button>
          <p className="pointer-events-none absolute inset-x-0 bottom-4 flex h-11 items-center justify-center text-sm text-white/70">
            {safeIndex + 1} of {photos.length}
          </p>
        </>
      ) : null}

      <button
        type="button"
        className="absolute inset-0 -z-10"
        onClick={onClose}
        aria-label="Close photo viewer"
      />
    </div>,
    document.body
  );
}

export function SharedPhotoGallery({
  photos,
  embedded = false,
  divided = true,
}: {
  photos: SharedPhoto[];
  embedded?: boolean;
  /** A full-width line above instead of a box around the photos. */
  divided?: boolean;
}) {
  const [lightboxIndex, setLightboxIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const gallery =
    photos.length === 0 ? (
      <p className="text-sm text-neutral-900">
        No photos were shared for this project.
      </p>
    ) : (
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
        {photos.map((photo, index) => (
          <button
            key={photo.id}
            type="button"
            onClick={() => {
              setLightboxIndex(index);
              setLightboxOpen(true);
            }}
            className={cn(
              "aspect-square overflow-hidden rounded-none border border-black bg-neutral-100",
              "transition-transform hover:scale-[1.02] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900"
            )}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={photo.thumb_url ?? photo.url}
              alt={photo.file_name}
              className="h-full w-full object-cover"
            />
          </button>
        ))}
      </div>
    );

  return (
    <>
      {embedded ? (
        gallery
      ) : (
        <PageSection
          title="Project photos"
          description="Photos of the project area shared by the homeowner."
          className={divided ? dividedSectionClassName : undefined}
        >
          {divided ? gallery : <SectionSurface>{gallery}</SectionSurface>}
        </PageSection>
      )}

      <PhotoLightbox
        photos={photos}
        initialIndex={lightboxIndex}
        open={lightboxOpen}
        onClose={() => setLightboxOpen(false)}
      />
    </>
  );
}
