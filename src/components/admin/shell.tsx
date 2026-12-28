"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { api } from "./client";
import { buttons } from "./fields";

const nav = [
  ["/admin", "Dashboard"],
  ["/admin/tabs", "Tabs and pages"],
  ["/admin/team", "Team"],
  ["/admin/founders", "Founding members"],
  ["/admin/events", "Events"],
  ["/admin/speakers", "Speakers"],
  ["/admin/recruiting", "Recruiting"],
  ["/admin/home", "Home page"],
  ["/admin/about", "About page"],
  ["/admin/contact", "Contact and footer"],
] as const;

export function Shell({ title, action, back, children }: { title: string; action?: ReactNode; back?: [string, string]; children: ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  return (
    <div className="min-h-dvh bg-white lg:grid lg:grid-cols-[15rem_1fr]">
      <header className="bg-navy text-white lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:p-6">
        <div className="flex items-center justify-between gap-3 px-4 py-3 lg:block lg:p-0">
          <Link href="/admin" className="text-xl font-semibold tracking-tight">PEVG <span className="font-normal text-columbia">admin</span></Link>
          <div className="flex items-center gap-4 lg:hidden">
            <Tools onLogOut={() => router.refresh()} />
          </div>
        </div>
        <nav aria-label="Admin" className="overflow-x-auto px-2 pb-2 lg:mt-8 lg:overflow-visible lg:p-0">
          <ul className="flex gap-1 lg:flex-col">
            {nav.map(([href, label]) => {
              const active = href === "/admin" ? path === href : path.startsWith(href);
              return (
                <li key={href} className="shrink-0">
                  <Link
                    href={href}
                    aria-current={active ? "page" : undefined}
                    className="block rounded-sm px-3 py-2.5 whitespace-nowrap text-columbia hover:bg-white/10 aria-[current]:bg-white/15 aria-[current]:font-medium aria-[current]:text-white lg:-mx-3"
                  >
                    {label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <div className="mt-auto hidden flex-col items-start gap-3 lg:flex">
          <Tools onLogOut={() => router.refresh()} />
        </div>
      </header>
      <main className="min-w-0 px-4 pt-8 sm:px-8 lg:px-12 lg:pt-12">
        <div className="max-w-4xl pb-10">
          {back && <Link href={back[0]} className="mb-3 inline-block font-medium text-mid underline underline-offset-4">{back[1]}</Link>}
          <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
            <h1 className="text-3xl font-medium tracking-tight break-words text-navy">{title}</h1>
            {action}
          </div>
          {children}
        </div>
      </main>
    </div>
  );
}

function Tools({ onLogOut }: { onLogOut: () => void }) {
  return (
    <>
      <a href="/" target="_blank" rel="noopener" className="py-2 text-columbia underline underline-offset-4 hover:text-white">View site</a>
      <button
        type="button"
        data-leaves
        className="cursor-pointer py-2 text-columbia underline underline-offset-4 hover:text-white"
        onClick={async () => {
          await api("logout", "POST").catch(() => {});
          onLogOut();
        }}
      >
        Log out
      </button>
    </>
  );
}

export function Done({ what }: { what?: string }) {
  const text = { added: "Added. The site is up to date.", draft: "Saved as a draft. Turn on Published when it is ready for the site.", deleted: "Deleted. The site is up to date." }[what ?? ""];
  if (!text) return null;
  return <p role="status" className="mb-6 bg-columbia/50 px-4 py-3 font-medium text-navy">{text}</p>;
}

export const AddLink = ({ href, children }: { href: string; children: ReactNode }) => <Link href={href} className={buttons.main}>{children}</Link>;
