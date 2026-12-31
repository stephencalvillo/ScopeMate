import assert from "node:assert/strict";
import test from "node:test";
import sharp from "sharp";
import { makeThumbnail } from "./thumbnail";

function solid(width: number, height: number) {
  return sharp({
    create: { width, height, channels: 3, background: "#884422" },
  }).jpeg();
}

test("scales a large photo down to 640px on its longest side", async () => {
  const thumbnail = await makeThumbnail(await solid(3000, 4000).toBuffer());
  const { width, height, format } = await sharp(thumbnail).metadata();
  assert.deepEqual([width, height, format], [480, 640, "webp"]);
});

test("turns sideways phone photos upright and drops their metadata", async () => {
  const sideways = await solid(4000, 3000)
    .withMetadata({ orientation: 6 })
    .toBuffer();
  const metadata = await sharp(await makeThumbnail(sideways)).metadata();
  assert.deepEqual([metadata.width, metadata.height], [480, 640]);
  assert.equal(metadata.exif, undefined);
});

test("does not enlarge a small image", async () => {
  const { width } = await sharp(
    await makeThumbnail(await solid(200, 100).toBuffer())
  ).metadata();
  assert.equal(width, 200);
});

test("rejects a file that is not an image", async () => {
  await assert.rejects(makeThumbnail(Buffer.from("not an image")));
});
