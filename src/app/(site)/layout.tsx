import type { ReactNode } from "react";
import { Footer } from "@/components/public/footer";
import { Header } from "@/components/public/header";
import { openingScript } from "@/components/public/opening-script";
import { Reveal } from "@/components/public/reveal";
import { getContent } from "@/server/data";

export default async function SiteLayout({ children }: { children: ReactNode }) {
  const { contact, home } = await getContent();
  return (
    <>
      {home.openingEnabled && <script dangerouslySetInnerHTML={{ __html: openingScript }} />}
      <Header />
      <main id="main" tabIndex={-1} className="outline-none">{children}</main>
      <Footer contact={contact} />
      <Reveal />
    </>
  );
}
