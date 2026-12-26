import sharp from "sharp";
import { adminRoute, UserError } from "@/server/api";
import { getStorage, type ImageType } from "@/server/storage";

// Vercel rejects request bodies over 4.5 MB. The browser compresses to well under this.
const MAX_BYTES = 4 * 1024 * 1024;
const formats: Record<string, ImageType> = { jpeg: "image/jpeg", png: "image/png", webp: "image/webp" };

/** Body is the raw image file. The type is read from the bytes, never from the file name or headers. */
export const POST = adminRoute(async (request) => {
  const tooBig = () => new UserError("That image is too large. Use one under 4 MB.", 413);
  if (Number(request.headers.get("content-length") ?? 0) > MAX_BYTES) throw tooBig();
  const data = Buffer.from(await request.arrayBuffer());
  if (data.length > MAX_BYTES) throw tooBig();

  const wrongType = () => new UserError("That file is not a JPG, PNG or WebP image.", 415);
  if (!data.length) throw wrongType();
  const image = sharp(data, { limitInputPixels: 40_000_000 });
  const info = await image.metadata().catch(() => {
    throw wrongType();
  });
  const type = formats[info.format ?? ""];
  if (!type) throw wrongType();
  // Decoding the whole file catches truncated or disguised files.
  await image.stats().catch(() => {
    throw new UserError("That image is damaged. Try another file.", 415);
  });
  return { url: await getStorage().save(data, type) };
});
