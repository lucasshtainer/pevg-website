import Link from "next/link";
import type { ReactNode } from "react";
import { Towers } from "./skyline";

export function Arrow({ className = "", back = false }: { className?: string; back?: boolean }) {
  return (
    <svg width="18" height="12" viewBox="0 0 18 12" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true" className={`arrow shrink-0 ${back ? "is-back" : ""} ${className}`}>
      {back ? <path d="M18 6H1.5M6.5 1l-5 5 5 5" /> : <path d="M0 6h16.5M11.5 1l5 5-5 5" />}
    </svg>
  );
}

const styles = {
  navy: "bg-navy text-white hover:bg-mid",
  white: "bg-white text-navy hover:bg-columbia",
};

/** The dark rectangular button. External links open in a new tab and say so. */
export function Button({ href, children, tone = "navy" }: { href: string; children: ReactNode; tone?: keyof typeof styles }) {
  const className = `inline-flex min-h-12 items-center gap-8 px-5 py-3 font-sans font-medium transition-colors duration-200 ${styles[tone]}`;
  return /^https?:/.test(href) ? (
    <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
      <span>{children}<NewTab /></span>
      <Arrow />
    </a>
  ) : (
    <Link href={href} className={className}>
      {children}
      <Arrow />
    </Link>
  );
}

export const NewTab = () => <span className="sr-only"> (opens in a new tab)</span>;

export function TextLink({ href, children }: { href: string; children: ReactNode }) {
  return /^https?:/.test(href) ? (
    <a href={href} target="_blank" rel="noopener noreferrer" className="ink-link is-lined py-1">{children}<NewTab /></a>
  ) : (
    <Link href={href} className="ink-link is-lined py-1">{children}</Link>
  );
}

/** Text typed in the admin panel. React escapes it; empty lines become paragraphs. */
export function Prose({ text, className = "" }: { text: string; className?: string }) {
  const paragraphs = text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  return (
    <div className={`max-w-[42rem] space-y-4 break-words ${className}`}>
      {paragraphs.map((p, i) => (
        <p key={i} className="whitespace-pre-line">{p}</p>
      ))}
    </div>
  );
}

/** The blue band at the top of every inner page, an echo of the opening screen. */
export function PageTop({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="relative overflow-hidden bg-columbia">
      <Towers className="absolute right-0 bottom-0 h-[42%] w-full max-w-4xl sm:h-full" />
      <div className="wrap relative flex min-h-[15rem] flex-col justify-start py-8 sm:justify-end sm:min-h-[21rem] sm:py-12">
        <h1 className="max-w-3xl font-sans text-[clamp(2.75rem,1.6rem+4.6vw,5.5rem)] leading-[0.98] font-medium tracking-[-0.04em] break-words text-navy">{title}</h1>
        {children}
      </div>
    </div>
  );
}

/** A section with a thin rule above it, a heading on the left and content on the right. */
export function Split({ title, children, first = false }: { title: string; children: ReactNode; first?: boolean }) {
  return (
    <section className="wrap" data-reveal>
      <div className={`grid gap-x-10 gap-y-6 py-14 sm:py-20 lg:grid-cols-[1fr_2fr] ${first ? "" : "border-t border-navy/25"}`}>
        <h2 className="title-lg">{title}</h2>
        <div className="min-w-0">{children}</div>
      </div>
    </section>
  );
}

export const initials = (name: string) =>
  name.split(/\s+/).filter(Boolean).map((w) => [...w][0]).filter((_, i, all) => i === 0 || i === all.length - 1).join("").toUpperCase();
