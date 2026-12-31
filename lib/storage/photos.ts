import { ALLOWED_PHOTO_MIME_TYPES, PHOTOS_BUCKET } from "@/lib/config/phase2";
import { createServiceClient } from "@/lib/db/supabase";
import {
  imageStoragePaths,
  saveThumbnail,
  signImages,
  withSignedImages,
  type SignedImage,
} from "@/lib/storage/thumbnails";
import type { ProjectPhoto } from "@/types";

export function getPhotoExtension(mimeType: string): string {
  switch (mimeType) {
    case "image/jpeg":
      return "jpg";
    case "image/png":
      return "png";
    case "image/webp":
      return "webp";
    default:
      throw new Error("Unsupported image type.");
  }
}

export function isAllowedPhotoMimeType(
  mimeType: string
): mimeType is (typeof ALLOWED_PHOTO_MIME_TYPES)[number] {
  return (ALLOWED_PHOTO_MIME_TYPES as readonly string[]).includes(mimeType);
}

export function buildPhotoStoragePath(
  homeownerId: string,
  projectId: string,
  photoId: string,
  mimeType: string
): string {
  const ext = getPhotoExtension(mimeType);
  return `${homeownerId}/${projectId}/${photoId}.${ext}`;
}

export async function uploadProjectPhoto({
  homeownerId,
  projectId,
  file,
  fileName,
  mimeType,
  fileSize,
  sortOrder,
}: {
  homeownerId: string;
  projectId: string;
  file: Buffer;
  fileName: string;
  mimeType: string;
  fileSize: number;
  sortOrder: number;
}): Promise<ProjectPhoto & SignedImage> {
  const supabase = createServiceClient();
  const photoId = crypto.randomUUID();
  const storagePath = buildPhotoStoragePath(
    homeownerId,
    projectId,
    photoId,
    mimeType
  );

  const { error: uploadError } = await supabase.storage
    .from(PHOTOS_BUCKET)
    .upload(storagePath, file, {
      contentType: mimeType,
      upsert: false,
    });

  if (uploadError) throw uploadError;
  await saveThumbnail(storagePath, file);

  const { data, error: insertError } = await supabase
    .from("project_photos")
    .insert({
      id: photoId,
      project_id: projectId,
      storage_path: storagePath,
      file_name: fileName,
      mime_type: mimeType,
      file_size: fileSize,
      sort_order: sortOrder,
    })
    .select("*")
    .single();

  if (insertError) {
    await supabase.storage.from(PHOTOS_BUCKET).remove(imageStoragePaths(storagePath));
    throw insertError;
  }

  const [photo] = await withSignedImages([data as ProjectPhoto]);
  return photo;
}

export async function deleteProjectPhoto(photo: ProjectPhoto): Promise<void> {
  const supabase = createServiceClient();

  const { error: storageError } = await supabase.storage
    .from(PHOTOS_BUCKET)
    .remove(imageStoragePaths(photo.storage_path));

  if (storageError) throw storageError;

  const { error: deleteError } = await supabase
    .from("project_photos")
    .delete()
    .eq("id", photo.id);

  if (deleteError) throw deleteError;
}

export async function listProjectPhotosWithUrls(
  projectId: string
): Promise<(ProjectPhoto & SignedImage)[]> {
  const supabase = createServiceClient();
  const { data, error } = await supabase
    .from("project_photos")
    .select("*")
    .eq("project_id", projectId)
    .order("sort_order", { ascending: true });

  if (error) throw error;

  return withSignedImages((data ?? []) as ProjectPhoto[]);
}

/**
 * Up to three cover photo URLs per project, in upload order, for project cards.
 * Small versions where they exist. One query plus one batch of signed URLs.
 */
export async function listProjectCoverPhotos(
  projectIds: string[],
  perProject = 3
): Promise<Record<string, string[]>> {
  if (projectIds.length === 0) return {};
  const supabase = createServiceClient();
  const { data, error } = await supabase
    .from("project_photos")
    .select("project_id, storage_path, sort_order, created_at")
    .in("project_id", projectIds)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });

  if (error) throw error;

  const pathsByProject = new Map<string, string[]>();
  for (const photo of data ?? []) {
    const list = pathsByProject.get(photo.project_id as string) ?? [];
    if (list.length < perProject) list.push(photo.storage_path as string);
    pathsByProject.set(photo.project_id as string, list);
  }

  const paths = [...pathsByProject.values()].flat();
  if (paths.length === 0) return {};

  const images = await signImages(paths);

  const result: Record<string, string[]> = {};
  for (const [projectId, list] of pathsByProject) {
    result[projectId] = list
      .map((path) => images.get(path))
      .map((image) => image?.thumb_url ?? image?.url)
      .filter((url): url is string => Boolean(url));
  }
  return result;
}
