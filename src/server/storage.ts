import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { del, put } from "@vercel/blob";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { images } from "@/db/schema";
import { dataDir } from "@/lib/data-dir";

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

const folder = () => path.join(dataDir(), "uploads");
const NAME = /^[a-z0-9-]+\.(jpg|png|webp)$/;

const diskStorage: ImageStorage = {
  async save(data, type) {
    const name = fileName(type);
    await mkdir(folder(), { recursive: true });
    await writeFile(path.join(folder(), name), data);
    return `/uploads/${name}`;
  },
  async remove(url) {
    const name = url.replace(/^\/uploads\//, "");
    if (url.startsWith("/uploads/") && NAME.test(name)) await unlink(path.join(folder(), name)).catch(() => {});
  },
};

/** For a site with a Neon database but no Blob store. */
const databaseStorage: ImageStorage = {
  async save(data, type) {
    const name = fileName(type);
    await (await getDb()).insert(images).values({ name, data: data.toString("base64") });
    return `/uploads/${name}`;
  },
  async remove(url) {
    if (url.startsWith("/uploads/")) await (await getDb()).delete(images).where(eq(images.name, url.slice("/uploads/".length)));
  },
};

/** Reads an image that this site serves itself, from /uploads. */
export async function readImage(name: string): Promise<Buffer | null> {
  if (!NAME.test(name)) return null;
  if (!process.env.DATABASE_URL) return readFile(path.join(folder(), name)).catch(() => null);
  const [row] = await (await getDb()).select({ data: images.data }).from(images).where(eq(images.name, name));
  return row ? Buffer.from(row.data, "base64") : null;
}

export function getStorage(): ImageStorage {
  if (process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID) return blobStorage;
  // Without DATABASE_URL, the database and photos share one folder: local, or on a Render disk.
  return process.env.DATABASE_URL ? databaseStorage : diskStorage;
}
