"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import logo from "@/assets/logo-small.webp";
import type { NavItem } from "@/server/admin-nav";
import { api } from "./client";

/** These hold single items at longer addresses, such as /admin/events/new. */
const holders = ["/admin/events", "/admin/speakers"];
const matches = (href: string, here: string) => here === href || (holders.includes(href) && here.startsWith(`${href}/`));

const row = "flex min-h-11 items-center justify-between gap-3 rounded-sm px-3 text-navy hover:bg-columbia/40 lg:min-h-9";
const chosen = "aria-[current]:bg-columbia aria-[current]:font-semibold";

// Which tabs were folded or unfolded by hand. Kept in this browser, so the menu stays the way it was left.
const FOLDS = "pevg-admin-menu";
const listeners = new Set<() => void>();
let inMemory = "{}";
const folds = {
  subscribe: (f: () => void) => {
    listeners.add(f);
    return () => void listeners.delete(f);
  },
  read: () => {
    try {
      return localStorage.getItem(FOLDS) ?? inMemory;
    } catch {
      return inMemory;
    }
  },
  set: (key: string, open: boolean) => {
    inMemory = JSON.stringify({ ...parse(folds.read()), [key]: open });
    try {
      localStorage.setItem(FOLDS, inMemory);
    } catch {}
    listeners.forEach((f) => f());
  },
};
function parse(text: string): Record<string, boolean> {
  try {
    return JSON.parse(text) ?? {};
  } catch {
    return {};
  }
}

function Item({ item, here }: { item: NavItem; here: string }) {
  const saved = parse(useSyncExternalStore(folds.subscribe, folds.read, () => "{}"));
  const inside = item.children?.some((c) => matches(c.href, here)) ?? false;
  // Team holds the most, so it starts open. The others open when you are in them.
  const open = saved[item.href] ?? (inside || (item.children?.length ?? 0) > 2);
  const name = (
    <>
      <span className="min-w-0 break-words">{item.label}</span>
      {item.hidden && <Hidden />}
    </>
  );
  return (
    <li>
      {item.children ? (
        <div className={`flex rounded-sm ${inside && !open ? "bg-columbia" : ""}`}>
          <button
            type="button"
            aria-expanded={open}
            aria-label={`${open ? "Fold" : "Unfold"} ${item.label}`}
            onClick={() => folds.set(item.href, !open)}
            className="flex w-8 shrink-0 cursor-pointer items-center justify-center rounded-sm text-navy hover:bg-columbia/40 max-lg:w-11"
          >
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true" className={`transition-transform duration-200 motion-reduce:transition-none ${open ? "" : "-rotate-90"}`}>
              <path d="M2 4l4 4 4-4" />
            </svg>
          </button>
          {/* The name opens its page. When you are already there, it folds the tab, like the arrow. */}
          <Link
            href={item.href}
            data-stays={inside ? "" : undefined}
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey || e.shiftKey) return;
              if (inside) e.preventDefault();
              folds.set(item.href, inside ? !open : true);
            }}
            className={`${row} min-w-0 flex-1 !pl-1 ${inside ? "font-semibold" : ""}`}
          >
            {name}
          </Link>
        </div>
      ) : (
        <Link href={item.href} aria-current={matches(item.href, here) ? "page" : undefined} className={`${row} ${chosen} !pl-9 max-lg:!pl-12`}>
          {name}
        </Link>
      )}
      {item.children && open && (
        <ul className="mb-2 ml-4 max-lg:ml-[1.35rem] border-l border-[#a9bbcf] pl-2">
          {item.children.map((c) => (
            <li key={c.href + c.label}>
              <Link href={c.href} aria-current={matches(c.href, here) ? "page" : undefined} className={`${row} ${chosen} text-base`}>
                <span className="min-w-0 break-words">{c.label}</span>
                {c.hidden && <Hidden />}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}

const Hidden = () => <span className="shrink-0 text-sm font-normal text-muted">Hidden</span>;

/** A tree of tabs and subtabs: always open beside the page on wide screens, behind a Menu button on small ones. */
export function AdminNav({ groups, at }: { groups: { title: string; items: NavItem[] }[]; at?: string }) {
  const path = usePathname();
  const router = useRouter();
  const here = at ?? path;
  // Remembers the page the menu was opened on, so it closes by itself on the next one.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === path;
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpenOn(null);
      button.current?.focus();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const all = groups.flatMap((g) => g.items);
  const parent = all.find((i) => i.children?.some((c) => matches(c.href, here)));
  const child = (parent?.children ?? all).find((c) => matches(c.href, here));
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-offwhite lg:h-dvh lg:overflow-y-auto lg:border-r lg:border-b-0">
      <a href="#admin-main" className="absolute top-2 left-2 z-50 -translate-y-20 bg-navy px-4 py-2 font-medium text-white focus:translate-y-0">
        Skip to content
      </a>
      <div className="flex h-16 items-center gap-3 px-4 lg:h-auto lg:px-6 lg:pt-6">
        <Link href="/admin" className="flex shrink-0 items-center gap-2.5" aria-label="PEVG admin overview">
          {/* eslint-disable-next-line @next/next/no-img-element -- already small, and needed at once */}
          <img src={logo.src} alt="" width={logo.width} height={logo.height} className="h-11 w-auto lg:h-14" />
          <span className="text-lg font-medium text-navy">Admin</span>
        </Link>
        <p className="min-w-0 flex-1 truncate text-right text-base text-muted lg:hidden">{[parent?.label, child?.label].filter(Boolean).join(" / ")}</p>
        <button ref={button} type="button" aria-expanded={open} aria-controls="admin-menu" onClick={() => setOpenOn(open ? null : path)} className="min-h-11 shrink-0 cursor-pointer rounded-sm border border-[#8593a6] bg-white px-4 font-medium text-navy lg:hidden">
          {open ? "Close" : "Menu"}
        </button>
      </div>
      <div id="admin-menu" className={`${open ? "block" : "hidden"} absolute inset-x-0 top-full h-[calc(100dvh-4rem)] overflow-y-auto border-t border-line bg-offwhite px-3 pt-3 pb-10 lg:static lg:block lg:h-auto lg:border-0 lg:pt-5 lg:pb-0`}>
        <nav aria-label="Admin">
          {groups.map((g) => (
            <div key={g.title} className="mb-5">
              {g.title && <h2 className="pr-3 pb-1 pl-9 text-sm font-medium text-muted max-lg:pl-12">{g.title}</h2>}
              <ul>{g.items.map((i) => <Item key={i.href + i.label} item={i} here={here} />)}</ul>
            </div>
          ))}
        </nav>
        <div className="flex gap-6 border-t border-line bg-offwhite px-3 pt-3 lg:sticky lg:bottom-0 lg:py-2">
          <a href="/" target="_blank" rel="noopener" className="py-2 text-mid underline underline-offset-4 hover:no-underline">View site</a>
          <button
            type="button"
            data-leaves
            className="cursor-pointer py-2 text-mid underline underline-offset-4 hover:no-underline"
            onClick={async () => {
              await api("logout", "POST").catch(() => {});
              router.refresh();
            }}
          >
            Log out
          </button>
        </div>
      </div>
    </header>
  );
}
