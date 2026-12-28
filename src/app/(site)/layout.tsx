import type { ReactNode } from "react";
import { Footer } from "@/components/public/footer";
import { Header } from "@/components/public/header";
import { Lions } from "@/components/public/lions";
import { openingScript } from "@/components/public/opening-script";
import { Reveal } from "@/components/public/reveal";
import { getContent, getVisibleTabs } from "@/server/data";

export default async function SiteLayout({ children }: { children: ReactNode }) {
  const [{ contact, home }, visible] = await Promise.all([getContent(), getVisibleTabs()]);
  const tabs = visible.map((t) => ({ slug: t.slug, label: t.label, button: t.kind === "recruiting" }));
  return (
    <>
      {home.openingEnabled && <script dangerouslySetInnerHTML={{ __html: openingScript }} />}
      <Header tabs={tabs} />
      <main id="main" tabIndex={-1} className="outline-none">{children}</main>
      <Footer contact={contact} tabs={tabs} />
      <Reveal />
      <Lions />
    </>
  );
}
