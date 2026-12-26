import path from "node:path";
import { readLocalImage } from "@/server/storage";

// Serves images from local disk during development. In production they come from Vercel Blob.
const types: Record<string, string> = { ".jpg": "image/jpeg", ".png": "image/png", ".webp": "image/webp" };

export async function GET(_: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  const data = await readLocalImage(name);
  if (!data) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(data), {
    headers: { "Content-Type": types[path.extname(name)]!, "Cache-Control": "public, max-age=31536000, immutable" },
  });
}
