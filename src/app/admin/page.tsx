import Link from "next/link";
import { Login } from "@/components/admin/login";
import { Shell } from "@/components/admin/shell";
import { buttons } from "@/components/admin/styles";
import { getAdminNav } from "@/server/admin-nav";
import { isAdmin } from "@/server/auth";
import { getBoard, getContent, getEvents, getPublicEvents, getSpeakers } from "@/server/data";

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const placeholder = /"\[[A-Z][^\]"]*\]|\[Add |Board Member Name|Speaker Name/;

/** Such as "5 people, 1 of them hidden". */
const count = (list: { visible: boolean }[], one: string, many?: string) => {
  const hidden = list.filter((x) => !x.visible).length;
  return plural(list.length, one, many) + (hidden ? `, ${hidden} hidden` : "");
};

export default async function Overview() {
  if (!(await isAdmin())) return <Login />;
  const [content, team, events, speakers, pub, nav] = await Promise.all([getContent(), getBoard(), getEvents(), getSpeakers(), getPublicEvents(), getAdminNav()]);
  const drafts = events.filter((e) => !e.published).length;
  const board = team.filter((m) => m.team === "board");
  const analysts = team.filter((m) => m.team === "analysts");
  const details: Record<string, string> = {
    "/admin/home": content.home.headline,
    "/admin/about": "Who we are, our story, what members learn",
    "/admin/team/board": count(board, "person", "people"),
    "/admin/team/analysts": count(analysts, "person", "people"),
    "/admin/team/founders": count(content.founders.people, "name"),
    "/admin/team/operating": plural(content.operating.people.length, "name"),
    "/admin/events": `${pub.upcoming.length} upcoming, ${pub.past.length} past${drafts ? `, ${plural(drafts, "draft")}` : ""}`,
    "/admin/speakers": count(speakers, "speaker"),
    "/admin/contact": content.contact.email || "No email address yet",
    "/admin/recruiting": content.recruiting.open ? "Applications are open" : "Applications are closed",
  };
  const unfinished = [
    ["/admin/home", "Home", content.home],
    ["/admin/about", "About", content.about],
    ["/admin/team/board", "Board", board],
    ["/admin/team/analysts", "Analysts", analysts],
    ["/admin/events", "Events", events.map((e) => ({ ...e, speakers: [] }))],
    ["/admin/speakers", "Speakers", speakers],
    ["/admin/contact", "Contact", content.contact],
    ["/admin/recruiting", "Recruiting", content.recruiting],
  ].filter(([, , value]) => placeholder.test(JSON.stringify(value))) as [string, string, unknown][];

  const line = (href: string, label: string, detail: string, hidden: boolean | undefined, sub = false) => (
    <Link href={href} className={`grid grid-cols-[1fr_auto] items-baseline gap-x-6 py-3 hover:bg-offwhite sm:grid-cols-[13rem_1fr_auto] ${sub ? "pl-5" : ""}`}>
      <span className={`min-w-0 break-words text-navy underline underline-offset-4 ${sub ? "" : "font-medium"}`}>{label}</span>
      <span className="order-last col-span-2 min-w-0 break-words text-base text-muted sm:order-none sm:col-span-1">{detail}</span>
      <span className={`text-base ${hidden ? "font-semibold text-navy" : "text-muted"}`}>{hidden ? "Hidden" : "On the site"}</span>
    </Link>
  );
  const pages = nav.find((g) => g.title === "Pages")!.items.filter((i) => i.href !== "/admin/tabs/new");
  return (
    <Shell title="Overview">
      <div className="mb-10 flex flex-wrap gap-2">
        <Link href="/admin/events/new" className={buttons.plain}>Add event</Link>
        <Link href="/admin/team/new?team=board" className={buttons.plain}>Add board member</Link>
        <Link href="/admin/team/new?team=analysts" className={buttons.plain}>Add analyst</Link>
      </div>
      {unfinished.length > 0 && (
        <p className="mb-10 border-l-4 border-mid bg-offwhite px-4 py-3">
          Placeholder text is still in{" "}
          {unfinished.map(([href, label], i) => (
            <span key={href}>
              {i > 0 && (i === unfinished.length - 1 ? " and " : ", ")}
              <Link href={href} className="font-medium text-mid underline underline-offset-4">{label}</Link>
            </span>
          ))}
          . Replace or delete it before you share the site.
        </p>
      )}
      <h2 className="mb-3 text-xl font-medium text-navy">What visitors can see</h2>
      <ul className="divide-y divide-line border-y border-line">
        {pages.map((p) => {
          // Only Team has parts of its own to list.
          const parts = p.children && p.children.length > 2 ? p.children.filter((c) => details[c.href] !== undefined) : [];
          return (
            <li key={p.href}>
              {line(p.href, p.label, parts.length ? "" : (details[p.href] ?? "Your own page"), p.hidden)}
              {parts.length > 0 && (
                <ul className="mb-2 ml-1 border-l border-[#a9bbcf]">
                  {parts.map((c) => <li key={c.href}>{line(c.href, c.label, details[c.href]!, p.hidden || c.hidden, true)}</li>)}
                </ul>
              )}
            </li>
          );
        })}
      </ul>
    </Shell>
  );
}
