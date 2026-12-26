import type { Metadata } from "next";
import { PageTop } from "@/components/public/ui";
import { getContent } from "@/server/data";

export const metadata: Metadata = {
  title: "Contact",
  description: "How to reach the Private Equity & Venture Group.",
  alternates: { canonical: "/contact" },
};

export default async function Contact() {
  const { contact } = await getContent();
  const big = "font-sans text-[clamp(1.375rem,1rem+2vw,2.5rem)] leading-tight font-medium tracking-[-0.03em]";
  const rows = [
    contact.email && { name: "Email", value: <a href={`mailto:${contact.email}`} className="ink-link is-lined break-all">{contact.email}</a> },
    contact.address && { name: "Address", value: <address className="wrap-anywhere whitespace-pre-line text-navy not-italic">{contact.address}</address> },
    contact.instagram && { name: "Instagram", value: <a href={contact.instagram} target="_blank" rel="noopener noreferrer" className="ink-link is-lined">Follow PEVG<span className="sr-only"> on Instagram (opens in a new tab)</span></a> },
    contact.linkedin && { name: "LinkedIn", value: <a href={contact.linkedin} target="_blank" rel="noopener noreferrer" className="ink-link is-lined">Connect with PEVG<span className="sr-only"> on LinkedIn (opens in a new tab)</span></a> },
  ].filter((x) => !!x);
  return (
    <>
      <PageTop title="Contact" view="downtown" />
      <div className="wrap py-14 sm:py-20">
        {!contact.email && <p className="mb-10 text-lg">Our email address will be posted here soon.</p>}
        <dl className="border-b border-navy/25">
          {rows.map((r) => (
            <div key={r.name} className="grid gap-x-10 gap-y-2 border-t border-navy/25 py-8 md:grid-cols-[1fr_2fr] md:items-baseline">
              <dt className="font-sans text-lg font-medium text-navy">{r.name}</dt>
              <dd className={`min-w-0 ${big}`}>{r.value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </>
  );
}
