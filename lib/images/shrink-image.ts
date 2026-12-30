/** Types the upload APIs accept. */
const SHRINKABLE_TYPES = ["image/jpeg", "image/png", "image/webp"];

/**
 * Vercel refuses any request over 4.5 MB before our code runs, so photos have
 * to be smaller than that when they leave the browser.
 */
export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;

type Drawable = {
  source: CanvasImageSource;
  width: number;
  height: number;
  release: () => void;
};

async function decode(file: File): Promise<Drawable> {
  try {
    const bitmap = await createImageBitmap(file);
    return {
      source: bitmap,
      width: bitmap.width,
      height: bitmap.height,
      release: () => bitmap.close(),
    };
  } catch {
    // Some phones can't do that with very large photos but can still show them.
    const url = URL.createObjectURL(file);
    try {
      const image = new Image();
      image.src = url;
      await image.decode();
      return {
        source: image,
        width: image.naturalWidth,
        height: image.naturalHeight,
        release: () => URL.revokeObjectURL(url),
      };
    } catch (error) {
      URL.revokeObjectURL(url);
      throw error;
    }
  }
}

async function drawAsJpeg(image: Drawable, maxEdge: number) {
  const scale = Math.min(1, maxEdge / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));
  const context = canvas.getContext("2d");
  if (!context) return null;
  // JPEG has no transparency; without this, see-through areas turn black.
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image.source, 0, 0, canvas.width, canvas.height);
  return new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, "image/jpeg", 0.85);
  });
}

function asJpegFile(blob: Blob, original: File) {
  const baseName = original.name.replace(/\.[^.]+$/, "") || "image";
  return new File([blob], `${baseName}.jpg`, { type: "image/jpeg" });
}

/** Scales an image down to `maxEdge`. Returns the original if it can't. */
export async function shrinkImage(file: File, maxEdge: number) {
  if (!SHRINKABLE_TYPES.includes(file.type)) return file;

  try {
    const image = await decode(file);
    try {
      const blob = await drawAsJpeg(image, maxEdge);
      return blob ? asJpegFile(blob, file) : file;
    } finally {
      image.release();
    }
  } catch {
    return file;
  }
}

/**
 * Makes a photo small enough to upload. Photos already under the limit are
 * sent untouched.
 */
export async function fitPhotoForUpload(file: File) {
  if (file.size <= MAX_UPLOAD_BYTES) return file;

  for (const maxEdge of [2400, 1600]) {
    const smaller = await shrinkImage(file, maxEdge);
    if (smaller.size <= MAX_UPLOAD_BYTES) return smaller;
  }

  throw new Error("That photo is too large to upload. Try a smaller one.");
}
