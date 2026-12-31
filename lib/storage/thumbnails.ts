import { after } from "next/server";
import { PHOTOS_BUCKET, SIGNED_URL_EXPIRY_SECONDS } from "@/lib/config/phase2";
import { createServiceClient } from "@/lib/db/supabase";
import { makeThumbnail } from "@/lib/images/thumbnail";

/** Small versions made after one page view, so a big project can't run long. */
const MAX_MADE_PER_REQUEST = 12;

export type SignedImage = {
  url: string;
  /** Null until the small version exists; show `url` instead. */
  thumb_url: string | null;
};

/** The small version sits next to the original in storage. */
export function thumbnailPath(storagePath: string) {
  return `${storagePath}.thumb.webp`;
}

/** Storage paths to remove along with an image. */
export function imageStoragePaths(storagePath: string) {
  return [storagePath, thumbnailPath(storagePath)];
}

/**
 * Saves a small version of an image. Never throws: without one, the original
 * is shown.
 */
export async function saveThumbnail(storagePath: string, image?: Buffer) {
  try {
    const bucket = createServiceClient().storage.from(PHOTOS_BUCKET);
    let bytes = image;
    if (!bytes) {
      const { data, error } = await bucket.download(storagePath);
      if (error || !data) throw error ?? new Error("Image not found.");
      bytes = Buffer.from(await data.arrayBuffer());
    }

    const { error } = await bucket.upload(
      thumbnailPath(storagePath),
      await makeThumbnail(bytes),
      { contentType: "image/webp", upsert: true }
    );
    if (error) throw error;
  } catch (error) {
    console.error("Could not make a small version of an image:", error);
  }
}

/** Images uploaded before small versions existed get one after they're viewed. */
function scheduleMissingThumbnails(storagePaths: string[]) {
  if (storagePaths.length === 0) return;
  try {
    after(async () => {
      for (const path of storagePaths.slice(0, MAX_MADE_PER_REQUEST)) {
        await saveThumbnail(path);
      }
    });
  } catch {
    // Outside a request there is nothing to run after.
  }
}

/** Links to each image and its small version, from one request to storage. */
export async function signImages(
  storagePaths: string[]
): Promise<Map<string, SignedImage>> {
  const images = new Map<string, SignedImage>();
  if (storagePaths.length === 0) return images;

  const { data, error } = await createServiceClient()
    .storage.from(PHOTOS_BUCKET)
    .createSignedUrls(
      storagePaths.flatMap(imageStoragePaths),
      SIGNED_URL_EXPIRY_SECONDS
    );
  if (error) throw error;

  const urlByPath = new Map<string, string>();
  for (const entry of data ?? []) {
    if (entry.path && entry.signedUrl) urlByPath.set(entry.path, entry.signedUrl);
  }

  const missing: string[] = [];
  for (const path of storagePaths) {
    const url = urlByPath.get(path);
    if (!url) continue;
    const thumbUrl = urlByPath.get(thumbnailPath(path)) ?? null;
    if (!thumbUrl) missing.push(path);
    images.set(path, { url, thumb_url: thumbUrl });
  }
  scheduleMissingThumbnails(missing);
  return images;
}

/** Adds links to rows that each have a stored image. */
export async function withSignedImages<T extends { storage_path: string }>(
  rows: T[]
): Promise<(T & SignedImage)[]> {
  const images = await signImages(rows.map((row) => row.storage_path));
  return rows.map((row) => {
    const image = images.get(row.storage_path);
    if (!image) throw new Error("Could not create photo URL.");
    return { ...row, ...image };
  });
}
