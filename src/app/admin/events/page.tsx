import { EventActions } from "@/components/admin/event-actions";
import { AddLink, Done, Shell } from "@/components/admin/shell";
import { isPast, shortDate, timeRange } from "@/lib/time";
import { requireAdminPage } from "@/server/auth";
import { getEvents } from "@/server/data";

export default async function Page({ searchParams }: { searchParams: Promise<{ done?: string }> }) {
  await requireAdminPage();
  const [events, { done }] = await Promise.all([getEvents(), searchParams]);
  const now = new Date();
  const groups = [
    ["Upcoming", events.filter((e) => !isPast(e, now)).reverse()],
    ["Past", events.filter((e) => isPast(e, now))],
  ] as const;
  return (
    <Shell title="Events" page="events" action={<AddLink href="/admin/events/new">Add event</AddLink>}>
      <Done what={done} />
      {!events.length && <p className="text-muted">No events yet. Add the first one and it will appear on the Events page.</p>}
      {groups.map(([name, list]) =>
        list.length ? (
          <section key={name} className="mb-10">
            <h2 className="mb-3 text-xl font-medium text-navy">{name}</h2>
            <ul className="divide-y divide-line border-y border-line">
              {list.map((e) => (
                <li key={e.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 py-4">
                  <div className="min-w-0 flex-1 basis-60">
                    <p className="font-medium break-words text-navy">{e.title}</p>
                    <p className="text-sm text-muted">{shortDate(e.startsAt)}, {timeRange(e)}</p>
                    {!e.published && <p className="text-sm font-medium text-mid">Draft, not on the site</p>}
                  </div>
                  <EventActions id={e.id} title={e.title} published={e.published} />
                </li>
              ))}
            </ul>
          </section>
        ) : null,
      )}
    </Shell>
  );
}
