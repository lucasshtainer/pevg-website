import { EventRow } from "@/components/public/event-card";
import { PageTop, Split } from "@/components/public/ui";
import { getPublicEvents, requireTab, tabMetadata } from "@/server/data";

export const generateMetadata = () => tabMetadata("events", "Upcoming and past PEVG events at Columbia University.");

export default async function Events() {
  const tab = await requireTab("events");
  const { upcoming, past } = await getPublicEvents();
  return (
    <>
      <PageTop tab={tab} />
      <Split title="Upcoming" first>
        {upcoming.length ? (
          <ul className="border-b border-navy/25">{upcoming.map((e) => <EventRow key={e.id} event={e} />)}</ul>
        ) : (
          <p>No events are scheduled right now. New ones will be posted here.</p>
        )}
      </Split>
      {past.length > 0 && (
        <Split title="Past">
          <ul className="border-b border-navy/25">{past.map((e) => <EventRow key={e.id} event={e} />)}</ul>
        </Split>
      )}
    </>
  );
}
