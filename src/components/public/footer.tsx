import Link from "next/link";
import type { Content } from "@/lib/content";
import { NewTab } from "./ui";

const pages = [["/about", "About"], ["/board", "Board"], ["/events", "Events"], ["/speakers", "Speakers"], ["/recruiting", "Recruiting"], ["/contact", "Contact"]] as const;

export function Footer({ contact }: { contact: Content["contact"] }) {
  const social = [["Instagram", contact.instagram], ["LinkedIn", contact.linkedin]].filter(([, url]) => url);
  const link = "ink-link !text-columbia py-1.5";
  return (
    <footer className="on-navy border-t border-columbia/30 bg-navy text-columbia">
      <div className="wrap pt-14 pb-10 sm:pt-20">
        <div className="grid gap-10 md:grid-cols-[2fr_1fr_1fr]">
          <div>
            <p className="font-sans text-4xl leading-none font-semibold tracking-[-0.04em] text-white">PEVG</p>
            <p className="mt-3 font-sans">Private Equity &amp; Venture Group</p>
          </div>
          <nav aria-label="Footer">
            <ul className="grid grid-cols-2 gap-x-8 md:grid-cols-1">
              {pages.map(([href, label]) => (
                <li key={href}><Link href={href} className={link}>{label}</Link></li>
              ))}
            </ul>
          </nav>
          {(social.length > 0 || contact.email) && (
            <ul>
              {contact.email && <li><a href={`mailto:${contact.email}`} className={`${link} break-all`}>{contact.email}</a></li>}
              {social.map(([label, url]) => (
                <li key={label}><a href={url} target="_blank" rel="noopener noreferrer" className={link}>{label}<NewTab /></a></li>
              ))}
            </ul>
          )}
        </div>
        {contact.disclaimer && <div className="mt-14 border-t border-columbia/30 pt-6"><p className="max-w-[46rem] text-[0.9375rem] leading-relaxed break-words whitespace-pre-line">{contact.disclaimer}</p></div>}
      </div>
    </footer>
  );
}
