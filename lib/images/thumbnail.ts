import sharp from "sharp";

/** Longest side of the small versions shown in grids and cards. */
export const THUMBNAIL_EDGE = 640;

/** Upright, without the original's hidden details such as GPS location. */
export async function makeThumbnail(image: Buffer): Promise<Buffer> {
  return sharp(image)
    .rotate()
    .resize({
      width: THUMBNAIL_EDGE,
      height: THUMBNAIL_EDGE,
      fit: "inside",
      withoutEnlargement: true,
    })
    .webp({ quality: 78 })
    .toBuffer();
}
