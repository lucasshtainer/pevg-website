"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

const links = [
  ["/about", "About"],
  ["/board", "Board"],
  ["/events", "Events"],
  ["/speakers", "Speakers"],
  ["/contact", "Contact"],
] as const;

export function Header() {
  const path = usePathname();
  const menu = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    const el = menu.current;
    if (el) el.open = false;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && el?.open) {
        el.open = false;
        el.querySelector("summary")?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [path]);

  const current = (href: string) => (path === href || path.startsWith(`${href}/`) ? "page" : undefined);
  const recruiting = "bg-navy px-4 py-2.5 font-medium text-white transition-colors duration-200 hover:bg-mid";
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white font-sans">
      <a href="#main" className="absolute top-2 left-2 z-50 -translate-y-20 bg-navy px-4 py-2 font-medium text-white focus:translate-y-0">
        Skip to content
      </a>
      <div className="wrap flex h-16 items-center justify-between lg:h-[4.5rem]">
        <Link href="/" className="py-2 text-[1.625rem] leading-none font-semibold tracking-[-0.04em] text-navy" aria-label="PEVG home">
          PEVG
        </Link>
        <nav aria-label="Main" className="hidden items-center gap-8 md:flex">
          {links.map(([href, label]) => (
            <Link key={href} href={href} aria-current={current(href)} className="ink-link py-2 !text-navy">{label}</Link>
          ))}
          <Link href="/recruiting" aria-current={current("/recruiting")} className={recruiting}>Recruiting</Link>
        </nav>
        {/* details works without JavaScript */}
        <details ref={menu} className="group/menu md:hidden">
          <summary className="flex h-11 cursor-pointer list-none items-center px-2 font-medium text-navy [&::-webkit-details-marker]:hidden">
            <span className="group-open/menu:hidden">Menu</span>
            <span className="hidden group-open/menu:inline">Close</span>
          </summary>
          <nav aria-label="Main" className="absolute inset-x-0 top-full h-[calc(100dvh-4rem)] overflow-y-auto border-t border-line bg-white px-5 pt-2 pb-8">
            <ul>
              {links.map(([href, label]) => (
                <li key={href} className="border-b border-line">
                  <Link href={href} aria-current={current(href)} className="block py-4 text-[1.75rem] leading-tight font-medium tracking-[-0.03em] text-navy aria-[current]:text-mid">{label}</Link>
                </li>
              ))}
            </ul>
            <Link href="/recruiting" className={`${recruiting} mt-6 block py-4 text-center text-lg`}>Recruiting</Link>
          </nav>
        </details>
      </div>
    </header>
  );
}
