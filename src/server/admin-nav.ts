import "server-only";
import { type TeamPart, teamParts } from "@/lib/tabs";
import { getTabs, getTeamParts, type Tab } from "./data";

export type NavItem = { href: string; label: string; hidden?: boolean; children?: NavItem[] };

/** The admin menu follows the site's own menu: a tab for each page, with the parts of that page inside it. */
export async function getAdminNav(): Promise<{ title: string; items: NavItem[] }[]> {
  const [tabs, shown] = await Promise.all([getTabs(), getTeamParts()]);
  const parts: Record<Exclude<Tab["kind"], "page">, NavItem[]> = {
    about: [{ href: "/admin/about", label: "Text" }],
    board: [
      ...(Object.keys(teamParts) as TeamPart[]).map((part) => ({ href: `/admin/team/${part}`, label: teamParts[part], hidden: !shown[part] })),
    ],
    events: [{ href: "/admin/events", label: "All events" }],
    speakers: [{ href: "/admin/speakers", label: "All speakers" }],
    contact: [{ href: "/admin/contact", label: "Contact details" }],
    recruiting: [{ href: "/admin/recruiting", label: "Text and dates" }],
  };
  const page = (t: Tab): NavItem => {
    const look = `/admin/tabs/${t.id}`;
    if (t.kind === "page") return { href: look, label: t.label, hidden: !t.visible };
    const children = [...parts[t.kind], { href: look, label: "Name and look" }];
    return { href: children[0]!.href, label: t.label, hidden: !t.visible, children };
  };
  return [
    { title: "", items: [{ href: "/admin", label: "Overview" }] },
    {
      title: "Pages",
      items: [
        { href: "/admin/home", label: "Home" },
        // On the site, Recruiting is always the button at the end.
        ...tabs.filter((t) => t.kind !== "recruiting").map(page),
        ...tabs.filter((t) => t.kind === "recruiting").map(page),
        { href: "/admin/tabs/new", label: "Add a page" },
      ],
    },
    { title: "Whole site", items: [{ href: "/admin/tabs", label: "Menu order" }, { href: "/admin/footer", label: "Footer" }] },
  ];
}
