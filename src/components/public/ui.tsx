import Link from "next/link";
import type { ReactNode } from "react";
import { type View, Vignette } from "./skyline";
import { Words } from "./words";

export function Arrow({ className = "", back = false }: { className?: string; back?: boolean }) {
  return (
    <svg width="18" height="12" viewBox="0 0 18 12" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true" className={`arrow shrink-0 ${back ? "is-back" : ""} ${className}`}>
      {back ? <path d="M18 6H1.5M6.5 1l-5 5 5 5" /> : <path d="M0 6h16.5M11.5 1l5 5-5 5" />}
    </svg>
  );
}

const styles = {
  navy: "bg-navy text-white [--fill:var(--color-mid)]",
  white: "bg-white text-navy [--fill:var(--color-columbia)]",
  mid: "bg-mid text-white [--fill:var(--color-white)] hover:text-navy focus-visible:text-navy",
};

/** On hover the color wipes across from the left and the arrow leaves as a new one arrives. */
export function Button({ href, children, tone = "navy" }: { href: string; children: ReactNode; tone?: keyof typeof styles }) {
  const className = `btn inline-flex min-h-13 items-center gap-10 px-6 py-3 font-sans font-medium ${styles[tone]}`;
  const arrows = (
    <span className="arrows" aria-hidden="true">
      <Arrow />
      <Arrow />
    </span>
  );
  return /^https?:/.test(href) ? (
    <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
      <span>{children}<NewTab /></span>
      {arrows}
    </a>
  ) : (
    <Link href={href} className={className}>
      <span>{children}</span>
      {arrows}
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
    <div className={`max-w-[42rem] space-y-4 wrap-anywhere ${className}`}>
      {paragraphs.map((p, i) => (
        <p key={i} className="whitespace-pre-line">{p}</p>
      ))}
    </div>
  );
}

/** The blue band at the top of every inner page. Each page has its own detail of the skyline drawing. */
export function PageTop({ title, view, children }: { title: string; view: View; children?: ReactNode }) {
  return (
    <div className="relative overflow-hidden bg-columbia">
      <div className="wrap relative flex min-h-[19rem] flex-col justify-start pt-9 sm:min-h-[24rem] sm:justify-end sm:pt-14 sm:pb-12 lg:min-h-[27rem]">
        <Vignette view={view} className="absolute right-[clamp(1.25rem,4.5vw,4rem)] bottom-0 h-[56%] w-[78%] sm:h-[88%] sm:w-[44%] lg:w-[54%]" />
        <h1 className="relative max-w-3xl font-sans text-[clamp(3.25rem,1.8rem+6vw,7.5rem)] leading-[0.95] font-medium tracking-[-0.045em] wrap-anywhere text-navy">
          <Words text={title} load />
        </h1>
        {children}
      </div>
    </div>
  );
}

/** A section with a thin rule above it, a heading on the left and content on the right. */
export function Split({ title, children, first = false }: { title: string; children: ReactNode; first?: boolean }) {
  return (
    <section className="wrap" data-reveal>
      {!first && <span className="rule" />}
      <div className="grid gap-x-10 gap-y-7 py-16 sm:py-24 lg:grid-cols-[1fr_2fr]">
        <h2 className="title-lg lg:sticky lg:top-28 lg:self-start"><Words text={title} /></h2>
        <div className="fade min-w-0">{children}</div>
      </div>
    </section>
  );
}

export const initials = (name: string) =>
  name.split(/\s+/).filter(Boolean).map((w) => [...w][0]).filter((_, i, all) => i === 0 || i === all.length - 1).join("").toUpperCase();
