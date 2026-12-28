import Link from "next/link";
import type { Content } from "@/lib/content";
import { NightCity } from "./skyline";
import { FooterRise } from "./footer-rise";
import type { NavTab } from "./header";
import { Email, NewTab } from "./ui";

/** Every page ends with the city at night, the name rising behind it. */
export function Footer({ contact, tabs }: { contact: Content["contact"]; tabs: NavTab[] }) {
  const social = [["Instagram", contact.instagram], ["LinkedIn", contact.linkedin]].filter(([, url]) => url);
  const link = "ink-link !text-columbia py-1.5";
  return (
    <footer className="on-navy overflow-hidden bg-navy text-columbia">
      <div className="wrap pt-16 sm:pt-24">
        <div className="grid gap-x-10 gap-y-12 lg:grid-cols-[3fr_2fr] xl:grid-cols-[2fr_1fr]">
          <div className="max-w-[34rem]">
            <p className="font-sans text-[clamp(1.75rem,1.4rem+1.6vw,2.75rem)] leading-[1.08] font-medium tracking-[-0.03em] text-white">Private Equity &amp; Venture Group</p>
            {contact.disclaimer && <p className="mt-6 text-[0.9375rem] leading-relaxed wrap-anywhere whitespace-pre-line">{contact.disclaimer}</p>}
          </div>
          <div className="grid grid-cols-[minmax(6rem,1fr)_auto] gap-x-6 gap-y-8 lg:gap-x-8">
            <nav aria-label="Footer">
              <ul>
                {tabs.map((t) => (
                  <li key={t.slug}><Link href={`/${t.slug}`} className={link}>{t.label}</Link></li>
                ))}
              </ul>
            </nav>
            {(social.length > 0 || contact.email) && (
              <ul className="min-w-0">
                {contact.email && <li><a href={`mailto:${contact.email}`} className={`${link} wrap-anywhere`}><Email address={contact.email} /></a></li>}
                {social.map(([label, url]) => (
                  <li key={label}><a href={url} target="_blank" rel="noopener noreferrer" className={link}>{label}<NewTab /></a></li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
      <FooterRise>
        <span className="footer-mark">PEVG</span>
        <NightCity className="footer-city" />
      </FooterRise>
    </footer>
  );
}
