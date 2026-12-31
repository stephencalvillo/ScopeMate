"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@clerk/nextjs";
import { ImagePlus, Loader2, Plus } from "lucide-react";
import { PhotoLightbox } from "@/components/share/shared-photo-gallery";
import {
  PageSection,
  SectionSurface,
} from "@/components/layout/page-section";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  deletePhoto,
  fetchPhotos,
  uploadPhoto,
  type ProjectPhotoWithUrl,
  type SharedPhoto,
} from "@/lib/phase2/client";

function PhotoDropZone({
  onFiles,
  uploading,
  compact = false,
  short = false,
  label,
  hint,
}: {
  onFiles: (files: FileList) => void;
  uploading: boolean;
  compact?: boolean;
  short?: boolean;
  label: string;
  hint?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  function openPicker() {
    if (!uploading) inputRef.current?.click();
  }

  function handleDragOver(event: React.DragEvent) {
    event.preventDefault();
    if (!uploading) setIsDragging(true);
  }

  function handleDragLeave(event: React.DragEvent) {
    event.preventDefault();
    if (event.currentTarget.contains(event.relatedTarget as Node)) return;
    setIsDragging(false);
  }

  function handleDrop(event: React.DragEvent) {
    event.preventDefault();
    setIsDragging(false);
    if (uploading || !event.dataTransfer.files.length) return;
    onFiles(event.dataTransfer.files);
  }

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        className="hidden"
        onChange={(event) => {
          if (event.target.files) onFiles(event.target.files);
          event.target.value = "";
        }}
      />
      <button
        type="button"
        disabled={uploading}
        onClick={openPicker}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={cn(
          "flex w-full items-center justify-center rounded-none border border-dashed text-center transition-colors",
          short
            ? "h-16 gap-3 px-4"
            : compact
              ? "aspect-square flex-col px-3 py-4"
              : "flex-col px-6 py-10",
          short || compact
            ? isDragging
              ? "border-neutral-400 bg-neutral-100"
              : "border-[var(--border)] bg-neutral-50 hover:border-neutral-300 hover:bg-neutral-100/80"
            : isDragging
              ? "border-neutral-400 bg-neutral-50"
              : "border-neutral-300 bg-white hover:border-neutral-400 hover:bg-neutral-50/80",
          uploading ? "cursor-wait opacity-70" : "cursor-pointer"
        )}
      >
        {uploading ? (
          <Loader2
            className={cn(
              "animate-spin text-neutral-900",
              short ? "h-5 w-5" : "h-8 w-8",
              compact && !short ? "mb-3" : undefined
            )}
          />
        ) : short ? (
          <ImagePlus className="h-5 w-5 shrink-0 text-neutral-900" />
        ) : compact || hint ? (
          <ImagePlus className="mb-3 h-8 w-8 text-neutral-900" />
        ) : null}
        <p className="text-sm text-neutral-900">{label}</p>
        {hint ? (
          <p className="mt-1 text-sm text-neutral-900">{hint}</p>
        ) : null}
      </button>
    </>
  );
}

/** Tiles in the project page's photo grid; the last one stands for the rest. */
const SIDEBAR_TILE_COUNT = 4;

function toSharedPhotos(photos: ProjectPhotoWithUrl[]): SharedPhoto[] {
  return photos.map((photo) => ({
    id: photo.id,
    file_name: photo.file_name,
    url: photo.url,
    thumb_url: photo.thumb_url,
  }));
}

export function PhotoUploadSection({
  projectId,
  embedded = false,
  layout = "default",
  previewApiBase,
  onPhotosChange,
}: {
  projectId: string;
  embedded?: boolean;
  layout?: "default" | "sidebar";
  previewApiBase?: string;
  onPhotosChange?: (photos: ProjectPhotoWithUrl[]) => void;
}) {
  const { getToken, isLoaded, isSignedIn } = useAuth();
  const tokenGetter = isSignedIn ? getToken : undefined;
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [photos, setPhotos] = useState<ProjectPhotoWithUrl[]>([]);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [lightboxIndex, setLightboxIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const isSidebar = layout === "sidebar";

  const loadPhotos = useCallback(async () => {
    try {
      if (previewApiBase) {
        const filled =
          typeof window !== "undefined" &&
          new URLSearchParams(window.location.search).get("photos") === "1";
        const response = await fetch(
          `${previewApiBase}/photos${filled ? "?filled=1" : ""}`
        );
        const data = await response.json();
        setPhotos(response.ok ? (data.photos ?? []) : []);
        return;
      }

      if (!isLoaded) return;

      const result = await fetchPhotos(projectId, tokenGetter);
      setPhotos(result);
    } catch {
      setPhotos([]);
    }
  }, [isLoaded, previewApiBase, projectId, tokenGetter]);

  useEffect(() => {
    loadPhotos();
  }, [loadPhotos]);

  useEffect(() => {
    onPhotosChange?.(photos);
  }, [onPhotosChange, photos]);

  async function handleFiles(files: FileList) {
    const imageFiles = Array.from(files).filter((file) =>
      file.type.startsWith("image/")
    );
    if (imageFiles.length === 0) return;

    setUploading(true);
    setError(null);

    try {
      for (const file of imageFiles) {
        if (previewApiBase) {
          setPhotos((current) => [
            ...current,
            {
              id: `local-${crypto.randomUUID()}`,
              project_id: projectId,
              storage_path: file.name,
              file_name: file.name,
              mime_type: file.type,
              file_size: file.size,
              sort_order: current.length,
              created_at: new Date().toISOString(),
              url: URL.createObjectURL(file),
            },
          ]);
          continue;
        }

        // One photo failing shouldn't stop the rest.
        try {
          const photo = await uploadPhoto(projectId, file, tokenGetter);
          setPhotos((current) => [...current, photo]);
        } catch (err) {
          setError(
            err instanceof Error ? err.message : "Could not upload photo."
          );
        }
      }
    } finally {
      setUploading(false);
    }
  }

  async function handleDelete(photoId: string) {
    setDeletingId(photoId);
    setError(null);

    try {
      if (!previewApiBase && !photoId.startsWith("local-")) {
        await deletePhoto(projectId, photoId, tokenGetter);
      }
      const deletedIndex = photos.findIndex((photo) => photo.id === photoId);
      const nextPhotos = photos.filter((photo) => photo.id !== photoId);
      setPhotos(nextPhotos);

      if (lightboxOpen) {
        if (nextPhotos.length === 0) {
          setLightboxOpen(false);
        } else {
          setLightboxIndex(Math.min(deletedIndex, nextPhotos.length - 1));
        }
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not delete photo."
      );
    } finally {
      setDeletingId(null);
    }
  }

  const sharedPhotos = toSharedPhotos(photos);
  const visiblePhotos = isSidebar ? photos.slice(0, SIDEBAR_TILE_COUNT) : photos;
  // The last tile is covered by the count, so it counts as one of the rest.
  const morePhotosCount =
    photos.length > visiblePhotos.length
      ? photos.length - visiblePhotos.length + 1
      : 0;

  function openPhotoPicker() {
    if (!uploading) fileInputRef.current?.click();
  }

  const sidebarEmpty = (
    <button
      type="button"
      disabled={uploading}
      onClick={openPhotoPicker}
      className={cn(
        "flex h-14 w-full items-center gap-3 rounded-none bg-neutral-100 px-4 text-left text-sm text-neutral-900 transition-colors hover:bg-neutral-200/80",
        uploading && "cursor-wait opacity-70"
      )}
    >
      {uploading ? (
        <Loader2 className="h-5 w-5 shrink-0 animate-spin text-neutral-900" aria-hidden />
      ) : (
        <ImagePlus className="h-5 w-5 shrink-0 text-neutral-900" aria-hidden />
      )}
      Click or add photos here
    </button>
  );

  const gallery = (
    <>
      {error ? <p className="text-sm text-red-600">{error}</p> : null}

      {photos.length === 0 ? (
        isSidebar ? (
          sidebarEmpty
        ) : (
          <PhotoDropZone
            onFiles={handleFiles}
            uploading={uploading}
            short
            label="Click or drag photos here"
          />
        )
      ) : (
        <div
          className={cn(
            "grid gap-2",
            isSidebar
              ? "grid-cols-2"
              : "grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4"
          )}
        >
          {visiblePhotos.map((photo, index) => {
            const showsMore =
              morePhotosCount > 0 && index === visiblePhotos.length - 1;

            return (
              <div
                key={photo.id}
                className={cn(
                  "group relative aspect-square overflow-hidden rounded-none",
                  isSidebar
                    ? "border border-black bg-neutral-100"
                    : "border border-black bg-white"
                )}
              >
                <button
                  type="button"
                  onClick={() => {
                    setLightboxIndex(index);
                    setLightboxOpen(true);
                  }}
                  className="h-full w-full cursor-zoom-in focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 focus-visible:ring-offset-2"
                  aria-label={
                    showsMore
                      ? `View ${morePhotosCount} more photos`
                      : `View ${photo.file_name}`
                  }
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={photo.thumb_url ?? photo.url}
                    alt={photo.file_name}
                    className="h-full w-full object-cover"
                  />
                  {showsMore ? (
                    <span className="absolute inset-0 flex items-center justify-center bg-neutral-900/60 text-xl font-semibold text-white">
                      +{morePhotosCount}
                    </span>
                  ) : null}
                </button>
              </div>
            );
          })}
          {isSidebar ? null : (
            <PhotoDropZone
              onFiles={handleFiles}
              uploading={uploading}
              compact
              label="Add more"
              hint="Click or drag"
            />
          )}
        </div>
      )}
    </>
  );

  const sidebar = (
    <section className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display text-lg text-neutral-900">Photos</h2>
        <button
          type="button"
          onClick={openPhotoPicker}
          disabled={uploading}
          className="inline-flex h-8 w-8 items-center justify-center rounded-none text-neutral-900 transition-colors hover:bg-neutral-100 hover:text-neutral-900 disabled:opacity-50"
          aria-label="Add photos"
        >
          <Plus className="h-4 w-4" aria-hidden />
        </button>
      </div>
      {gallery}
    </section>
  );

  return (
    <>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        className="hidden"
        onChange={(event) => {
          if (event.target.files) handleFiles(event.target.files);
          event.target.value = "";
        }}
      />

      {isSidebar ? (
        sidebar
      ) : embedded ? (
        gallery
      ) : (
        <PageSection
          title="Project photos"
          description="Photos help contractors understand your space. No need for perfect angles."
          action={
            photos.length === 0 ? (
              <Button
                type="button"
                variant="secondary"
                disabled={uploading}
                onClick={openPhotoPicker}
              >
                <Plus className="h-4 w-4" aria-hidden />
                Add photos
              </Button>
            ) : null
          }
        >
          {gallery}
        </PageSection>
      )}

      <PhotoLightbox
        photos={sharedPhotos}
        initialIndex={lightboxIndex}
        open={lightboxOpen}
        onClose={() => setLightboxOpen(false)}
        onRemovePhoto={(photo) => void handleDelete(photo.id)}
        removingPhotoId={deletingId}
      />
    </>
  );
}
