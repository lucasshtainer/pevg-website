import Image from "next/image";
import { initials } from "./ui";

/** Blue by default, full color on hover or focus. The uploaded file is never changed. */
export function Portrait({ name, src, sizes, focusable = false, className = "" }: { name: string; src: string; sizes: string; focusable?: boolean; className?: string }) {
  if (!src) {
    return (
      <div className={`flex aspect-4/5 items-center justify-center bg-columbia font-sans text-[clamp(2rem,1rem+3vw,3.75rem)] font-medium tracking-[-0.04em] text-navy ${className}`} aria-hidden="true">
        {initials(name)}
      </div>
    );
  }
  return (
    <div
      className={`portrait aspect-4/5 ${className}`}
      // With no link on the card, the photo itself takes focus so keyboard users can see it in color.
      {...(focusable ? { tabIndex: 0, role: "group", "aria-label": `Photo of ${name}` } : {})}
    >
      <Image src={src} alt="" fill sizes={sizes} className="is-blue" />
      <Image src={src} alt={`Portrait of ${name}`} fill sizes={sizes} className="is-real" />
    </div>
  );
}
