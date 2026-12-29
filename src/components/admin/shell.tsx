import Link from "next/link";
import type { ReactNode } from "react";
import { type BuiltIn, type TeamPart, teamParts } from "@/lib/tabs";
import { getAdminNav } from "@/server/admin-nav";
import { getTabs, getTeamParts } from "@/server/data";
import { AdminNav } from "./nav";
import { buttons } from "./styles";
import { ToggleButton } from "./toggle";

/**
 * The frame around every admin page: the menu, the title, and whether visitors can see what is edited here.
 * "page" is the site page it belongs to: a built-in one, or the id of a tab.
 */
export async function Shell({
  title,
  action,
  back,
  page,
  look = false,
  part,
  at,
  children,
}: {
  title: string;
  action?: ReactNode;
  back?: [string, string];
  page?: BuiltIn | "home" | (string & {});
  /** The "Name and look" form has its own switch, so it gets no second one. */
  look?: boolean;
  /** The part of the Team page this is. It can be hidden on its own. */
  part?: TeamPart;
  /** The menu item to mark, when the address is not in the menu. */
  at?: string;
  children: ReactNode;
}) {
  const [groups, tabs, shown] = await Promise.all([getAdminNav(), getTabs(), getTeamParts()]);
  const tab = page ? tabs.find((t) => t.kind === page || t.id === page) : undefined;
  const address = page === "home" ? "/" : tab && `/${tab.slug}`;
  const off = tab && !tab.visible;
  // Forms for one person or event have a switch for that person or event instead.
  const control = back || look || !tab ? null : part ? { collection: "parts", id: part, name: teamParts[part], visible: shown[part] } : off ? null : { collection: "tabs", id: tab.id, name: `the ${tab.label} page`, visible: true };
  return (
    <div className="admin min-h-dvh bg-white lg:grid lg:grid-cols-[17rem_1fr]">
      <AdminNav groups={groups} at={at} />
      <main id="admin-main" tabIndex={-1} className="min-w-0 px-4 pt-7 outline-none sm:px-8 lg:px-12 lg:pt-10">
        <div className="max-w-4xl pb-10">
          {back && <Link href={back[0]} className="mb-3 inline-block font-medium text-mid underline underline-offset-4">{back[1]}</Link>}
          <div className="mb-8">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h1 className="min-w-0 text-3xl font-medium tracking-tight break-words text-navy">{title}</h1>
              {action}
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-2 empty:hidden">
              {control && (
                <div className="flex flex-wrap items-center gap-3">
                  <span className={`text-base ${control.visible ? "text-muted" : "font-semibold text-navy"}`}>{control.visible ? "On the site" : "Hidden on the site"}</span>
                  <ToggleButton {...control} here />
                </div>
              )}
              {address && !off && <a href={address} target="_blank" rel="noopener" className="py-2 text-base text-mid underline underline-offset-4 hover:no-underline">View the {page === "home" ? "home" : tab!.label} page</a>}
            </div>
            {off && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-l-4 border-mid bg-offwhite px-4 py-3">
                <p className="font-medium text-navy">The {tab.label} page is hidden, so visitors cannot see anything on it.</p>
                {!look && <ToggleButton collection="tabs" id={tab.id} name={`the ${tab.label} page`} visible={false} here />}
              </div>
            )}
          </div>
          {children}
        </div>
      </main>
    </div>
  );
}

export function Done({ what }: { what?: string }) {
  const text = {
    added: "Added. The site is up to date.",
    hidden: "Added, but hidden. Choose Show when it is ready for the site.",
    draft: "Saved as a draft. Choose Publish when it is ready for the site.",
    deleted: "Deleted. The site is up to date.",
  }[what ?? ""];
  if (!text) return null;
  return <p role="status" className="mb-6 bg-columbia/50 px-4 py-3 font-medium text-navy">{text}</p>;
}

export const AddLink = ({ href, children }: { href: string; children: ReactNode }) => <Link href={href} className={buttons.main}>{children}</Link>;
