import path from "node:path";
import { readImage } from "@/server/storage";

// Serves images kept in the database or, locally, on disk. Images in Vercel Blob have their own address.
const types: Record<string, string> = { ".jpg": "image/jpeg", ".png": "image/png", ".webp": "image/webp" };

export async function GET(_: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  const data = await readImage(name);
  if (!data) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(data), {
    headers: { "Content-Type": types[path.extname(name)]!, "Cache-Control": "public, max-age=31536000, immutable" },
  });
}
