"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { type SyntheticEvent, useCallback, useEffect, useRef } from "react";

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
  const nav = useRef<HTMLElement>(null);
  const glide = useRef<HTMLSpanElement>(null);

  // One underline for the whole menu. It rests under the current page and slides to the link in use.
  const slideTo = useCallback((link: HTMLElement | null) => {
    const line = glide.current;
    if (!line) return;
    if (link) line.style.transform = `translateX(${link.offsetLeft}px) scaleX(${link.offsetWidth / 100})`;
    line.style.opacity = link ? "1" : "0";
  }, []);
  const rest = useCallback(() => slideTo(nav.current?.querySelector<HTMLElement>(".nav-link[aria-current]") ?? null), [slideTo]);
  const onLink = (e: SyntheticEvent) => {
    const link = (e.target as HTMLElement).closest<HTMLElement>(".nav-link");
    if (link) slideTo(link);
  };
  useEffect(() => {
    nav.current?.classList.add("has-glide");
    rest();
    void document.fonts.ready.then(rest);
    window.addEventListener("resize", rest);
    return () => window.removeEventListener("resize", rest);
  }, [path, rest]);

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

  const close = () => {
    if (menu.current) menu.current.open = false;
  };
  const current = (href: string) => (path === href || path.startsWith(`${href}/`) ? "page" : undefined);
  const recruiting = "btn bg-navy px-5 py-2.5 font-medium text-white [--fill:var(--color-mid)]";
  return (
    <header onClick={(e) => (e.target as HTMLElement).closest("a") && close()} className="sticky top-0 z-40 border-b border-line bg-white font-sans">
      <a href="#main" className="absolute top-2 left-2 z-50 -translate-y-20 bg-navy px-4 py-2 font-medium text-white focus:translate-y-0">
        Skip to content
      </a>
      <div className="wrap flex h-16 items-center justify-between lg:h-[4.5rem]">
        <Link href="/" className="py-2 text-[1.625rem] leading-none font-semibold tracking-[-0.04em] text-navy" aria-label="PEVG home">
          PEVG
        </Link>
        <nav ref={nav} aria-label="Main" className="relative hidden items-center gap-8 md:flex" onPointerOver={onLink} onPointerLeave={rest} onFocus={onLink} onBlur={rest}>
          {links.map(([href, label]) => (
            <Link key={href} href={href} aria-current={current(href)} className="nav-link ink-link py-2 !text-navy">{label}</Link>
          ))}
          <span ref={glide} className="glide" />
          <Link href="/recruiting" aria-current={current("/recruiting")} className={recruiting}><span>Recruiting</span></Link>
        </nav>
        {/* details works without JavaScript */}
        <details ref={menu} className="group/menu md:hidden" onBlur={(e) => e.relatedTarget && !e.currentTarget.contains(e.relatedTarget) && close()}>
          <summary className="flex h-11 cursor-pointer list-none items-center px-2 font-medium text-navy [&::-webkit-details-marker]:hidden">
            <span className="group-open/menu:hidden">Menu</span>
            <span className="hidden group-open/menu:inline">Close</span>
          </summary>
          <nav aria-label="Main" className="absolute inset-x-0 top-full h-[calc(100dvh-4rem)] overflow-y-auto border-t border-line bg-white px-5 pt-2 pb-8">
            <ul>
              {links.map(([href, label], i) => (
                <li key={href} className="menu-item border-b border-line" style={{ animationDelay: `${i * 35}ms` }}>
                  <Link href={href} aria-current={current(href)} className="block py-4 text-[2.25rem] leading-tight font-medium tracking-[-0.03em] text-navy aria-[current]:text-mid">{label}</Link>
                </li>
              ))}
            </ul>
            <Link href="/recruiting" className={`${recruiting} mt-6 block py-4 text-center text-lg`}><span>Recruiting</span></Link>
          </nav>
        </details>
      </div>
    </header>
  );
}
