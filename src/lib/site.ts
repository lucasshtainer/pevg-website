export const SITE_NAME = "Private Equity & Venture Group";
export const DESCRIPTION = "PEVG is a student club at Columbia University for learning private equity and venture capital.";

/** The public address, used for the sitemap and link previews. */
export function siteUrl(): string {
  const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  const fallback = host ? `https://${host}` : process.env.RENDER_EXTERNAL_URL || "http://localhost:3000";
  const given = process.env.SITE_URL?.trim();
  if (!given) return fallback;
  try {
    return new URL(/^https?:\/\//i.test(given) ? given : `https://${given}`).origin;
  } catch {
    return fallback;
  }
}
