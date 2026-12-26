import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";
import { getPublicEvents } from "@/server/data";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const { all } = await getPublicEvents();
  return [
    ...["", "/about", "/board", "/events", "/speakers", "/recruiting", "/contact"].map((path) => ({ url: `${base}${path}` })),
    ...all.map((e) => ({ url: `${base}/events/${e.slug}`, lastModified: e.updatedAt })),
  ];
}
