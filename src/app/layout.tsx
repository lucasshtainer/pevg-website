import type { Metadata, Viewport } from "next";
import { EB_Garamond, Hanken_Grotesk, Source_Serif_4 } from "next/font/google";
import type { ReactNode } from "react";
import { DESCRIPTION, SITE_NAME, siteUrl } from "@/lib/site";
import "./globals.css";

const hanken = Hanken_Grotesk({ subsets: ["latin", "latin-ext"], variable: "--font-hanken", display: "swap" });
const source = Source_Serif_4({ subsets: ["latin", "latin-ext"], variable: "--font-source", display: "swap" });

// Only for the letters PEVG.
const garamond = EB_Garamond({ subsets: ["latin"], weight: "500", variable: "--font-garamond", display: "swap" });

// Content comes from the database on every visit, so saved changes show right away.
export const dynamic = "force-dynamic";

export function generateMetadata(): Metadata {
  return {
    metadataBase: new URL(siteUrl()),
    title: { default: `PEVG | ${SITE_NAME}`, template: "%s | PEVG" },
    description: DESCRIPTION,
    openGraph: { type: "website", siteName: "PEVG", locale: "en_US" },
    twitter: { card: "summary_large_image" },
  };
}

export const viewport: Viewport = { themeColor: "#b9d9eb" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    // The opening script adds a class to <html> before React starts.
    <html lang="en" className={`${hanken.variable} ${source.variable} ${garamond.variable}`} suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
