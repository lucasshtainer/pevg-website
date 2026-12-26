export const SITE_NAME = "Private Equity & Venture Group";
export const DESCRIPTION = "PEVG is a student club at Columbia University for learning private equity and venture capital.";

/** The public address, used for the sitemap and link previews. */
export function siteUrl(): string {
  const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  const url = process.env.SITE_URL || (host ? `https://${host}` : "http://localhost:3000");
  return url.replace(/\/+$/, "");
}
