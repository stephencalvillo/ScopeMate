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
import { usePhotoSwipe } from "@/components/share/use-photo-swipe";
import { cn } from "@/lib/utils";
import type { SharedPhoto } from "@/lib/phase2/client";

const lightboxButtonClassName =
  "flex h-11 w-11 items-center justify-center rounded-none bg-white/10 text-white hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white disabled:opacity-60";

/** Position in a list that loops around in both directions. */
function wrapIndex(index: number, length: number) {
  return ((index % length) + length) % length;
}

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
  // Keeps counting past either end, so each step has its own place in the strip.
  const [index, setIndex] = useState(initialIndex);
  const [photoCount, setPhotoCount] = useState(photos.length);
  const [menuOpen, setMenuOpen] = useState(false);

  // After a removal, stay in the same place, or on the last photo.
  if (photoCount !== photos.length) {
    setPhotoCount(photos.length);
    if (photoCount > 0 && photos.length > 0) {
      setIndex(Math.min(wrapIndex(index, photoCount), photos.length - 1));
    }
  }

  useEffect(() => {
    if (open) setIndex(initialIndex);
  }, [open, initialIndex]);

  const step = useCallback((by: 1 | -1) => {
    setIndex((current) => current + by);
  }, []);
  const goPrev = useCallback(() => step(-1), [step]);
  const goNext = useCallback(() => step(1), [step]);

  const hasMultiple = photos.length > 1;
  const stripRef = usePhotoSwipe({
    enabled: open && hasMultiple,
    index,
    onChange: step,
  });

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

  const safeIndex = wrapIndex(index, photos.length);
  const photo = photos[safeIndex];
  const isRemoving = removingPhotoId === photo.id;

  // Portal to <body> so the viewer covers the whole window, including the
  // sticky header and footer, instead of being trapped inside a page section.
  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center overflow-hidden bg-neutral-950/90"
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
      <div ref={stripRef} className="absolute inset-0">
        {(hasMultiple ? [index - 1, index, index + 1] : [index]).map((place) => {
          const placed = photos[wrapIndex(place, photos.length)];
          return (
            <div
              key={place}
              className="absolute inset-0 flex items-center justify-center"
              style={{ transform: `translateX(${(place - index) * 100}%)` }}
              aria-hidden={place !== index || undefined}
              onClick={(event) => {
                if (event.target === event.currentTarget) onClose();
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={placed.url}
                alt={placed.file_name}
                draggable={false}
                className="max-h-[calc(100dvh-10rem)] w-full rounded-none object-contain md:max-h-[80vh] md:w-auto md:max-w-[calc(100vw-10rem)]"
              />
            </div>
          );
        })}
      </div>

      {hasMultiple ? (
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
