import Link from "next/link";
import { Login } from "@/components/admin/login";
import { Shell } from "@/components/admin/shell";
import { isAdmin } from "@/server/auth";
import { getBoard, getContent, getEvents, getPublicEvents, getSpeakers, getTabs } from "@/server/data";

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export default async function Dashboard() {
  if (!(await isAdmin())) return <Login />;
  const [content, board, events, speakers, pub, tabs] = await Promise.all([getContent(), getBoard(), getEvents(), getSpeakers(), getPublicEvents(), getTabs()]);
  const drafts = events.filter((e) => !e.published).length;
  const rows = [
    ["/admin/tabs", "Tabs and pages", `${tabs.filter((t) => t.visible).length} shown, ${tabs.filter((t) => !t.visible).length} hidden`],
    ["/admin/team", "Team", `${plural(board.filter((m) => m.visible && m.team === "board").length, "board member")} and ${plural(board.filter((m) => m.visible && m.team === "analysts").length, "analyst")} shown`],
    ["/admin/founders", "Founding members", content.founders.visible ? `${plural(content.founders.people.filter((p) => p.visible).length, "name")} shown` : "Hidden on the site"],
    ["/admin/events", "Events", `${pub.upcoming.length} upcoming, ${pub.past.length} past, ${plural(drafts, "draft")}`],
    ["/admin/speakers", "Speakers", `${speakers.filter((s) => s.visible).length} shown, ${speakers.filter((s) => s.visible && s.featured).length} on the home page`],
    ["/admin/recruiting", "Recruiting", content.recruiting.open ? "Open" : "Closed"],
    ["/admin/home", "Home page", `Headline: ${content.home.headline}`],
    ["/admin/about", "About page", "Who we are, our story, what members learn"],
    ["/admin/contact", "Contact and footer", content.contact.email || "No email address yet"],
  ] as const;
  const text = JSON.stringify([content, board, events, speakers]);
  const placeholders = /"\[[A-Z][^\]"]*\]|\[Add |Board Member Name|Speaker Name/.test(text);
  return (
    <Shell title="Dashboard">
      {placeholders && (
        <p className="mb-8 border-l-4 border-mid bg-offwhite px-4 py-3">
          Some pages still show placeholder text, such as “Board Member Name” or “[Add story]”. Replace or delete it before you share the site.
        </p>
      )}
      <ul className="divide-y divide-line border-y border-line">
        {rows.map(([href, name, detail]) => (
          <li key={href}>
            <Link href={href} className="grid gap-x-6 py-4 hover:bg-offwhite sm:grid-cols-[12rem_1fr]">
              <span className="font-medium text-navy underline underline-offset-4">{name}</span>
              <span className="break-words text-muted">{detail}</span>
            </Link>
          </li>
        ))}
      </ul>
    </Shell>
  );
}
