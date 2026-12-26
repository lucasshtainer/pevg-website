import type { Metadata } from "next";
import { EventRow } from "@/components/public/event-card";
import { PageTop, Split } from "@/components/public/ui";
import { getPublicEvents } from "@/server/data";

export const metadata: Metadata = {
  title: "Events",
  description: "Upcoming and past PEVG events at Columbia University.",
  alternates: { canonical: "/events" },
};

export default async function Events() {
  const { upcoming, past } = await getPublicEvents();
  return (
    <>
      <PageTop title="Events" view="hall" />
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
