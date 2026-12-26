import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { del, put } from "@vercel/blob";

/** The only thing the app knows about image storage. */
export interface ImageStorage {
  /** Stores an image and returns the address to show it from. */
  save(data: Buffer, type: ImageType): Promise<string>;
  /** Removes an image. Does nothing for addresses it does not own. */
  remove(url: string): Promise<void>;
}

export const imageTypes = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" } as const;
export type ImageType = keyof typeof imageTypes;

const fileName = (type: ImageType) => `${randomUUID()}.${imageTypes[type]}`;

const blobStorage: ImageStorage = {
  async save(data, type) {
    const { url } = await put(`images/${fileName(type)}`, data, {
      access: "public",
      contentType: type,
      cacheControlMaxAge: 31_536_000,
    });
    return url;
  },
  async remove(url) {
    if (url.startsWith("https://")) await del(url);
  },
};

const folder = path.join(process.cwd(), ".data", "uploads");
const LOCAL_NAME = /^[a-z0-9-]+\.(jpg|png|webp)$/;

const diskStorage: ImageStorage = {
  async save(data, type) {
    const name = fileName(type);
    await mkdir(folder, { recursive: true });
    await writeFile(path.join(folder, name), data);
    return `/uploads/${name}`;
  },
  async remove(url) {
    const name = url.replace(/^\/uploads\//, "");
    if (url.startsWith("/uploads/") && LOCAL_NAME.test(name)) await unlink(path.join(folder, name)).catch(() => {});
  },
};

export async function readLocalImage(name: string): Promise<Buffer | null> {
  return LOCAL_NAME.test(name) ? readFile(path.join(folder, name)).catch(() => null) : null;
}

export function getStorage(): ImageStorage {
  if (process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID) return blobStorage;
  // Files written to a Vercel function disappear, so refuse instead of losing photos.
  if (process.env.VERCEL) throw new Error("No Blob store is connected. Connect one in the Vercel project.");
  return diskStorage;
}
