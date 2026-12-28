import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";
import { getPublicEvents, getVisibleTabs } from "@/server/data";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const [{ all }, tabs] = await Promise.all([getPublicEvents(), getVisibleTabs()]);
  return [
    ...["", ...tabs.map((t) => `/${t.slug}`)].map((path) => ({ url: `${base}${path}` })),
    ...all.map((e) => ({ url: `${base}/events/${e.slug}`, lastModified: e.updatedAt })),
  ];
}
