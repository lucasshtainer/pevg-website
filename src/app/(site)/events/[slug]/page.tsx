import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { EventArt } from "@/components/public/event-card";
import { Portrait } from "@/components/public/portrait";
import { role } from "@/components/public/speaker-card";
import { Button, Prose, TextLink } from "@/components/public/ui";
import { Words } from "@/components/public/words";
import { isPast, longDate, timeRange } from "@/lib/time";
import { getOpenTab, getPublicEvents } from "@/server/data";

type Props = { params: Promise<{ slug: string }> };
const find = async ({ params }: Props) => {
  const { slug } = await params;
  return (await getPublicEvents()).all.find((e) => e.slug === slug);
};

export async function generateMetadata(props: Props): Promise<Metadata> {
  const event = await find(props);
  if (!event) return { title: "Event not found" };
  const description = `${longDate(event.startsAt)}, ${timeRange(event)}. ${event.description}`.replace(/\s+/g, " ").slice(0, 160);
  return {
    title: event.title,
    description,
    alternates: { canonical: `/events/${event.slug}` },
    openGraph: { title: event.title, description, images: [event.imageUrl || "/opengraph-image.png"] },
  };
}

export default async function EventPage(props: Props) {
  const event = await find(props);
  if (!event) notFound();
  const past = isPast(event);
  const speakersOpen = !!(await getOpenTab("speakers"));
  const row = "person group grid grid-cols-[4.5rem_1fr] items-center gap-4 border-t border-line py-4";
  return (
    <article className="wrap pt-8 pb-16 sm:pt-12 sm:pb-28">
      <p><TextLink href="/events">All events</TextLink></p>
      <h1 className="mt-6 mb-10 max-w-[18ch] font-sans text-[clamp(2.75rem,1.5rem+4.6vw,6rem)] leading-none font-medium tracking-[-0.045em] text-balance wrap-anywhere text-navy"><Words text={event.title} load /></h1>
      <div className="grid gap-x-14 gap-y-10 lg:grid-cols-[3fr_2fr] lg:grid-rows-[auto_1fr]">
        <EventArt event={event} sizes="(min-width: 1024px) 55vw, 95vw" className="w-full self-start" />
        <div className="min-w-0 self-start border-t border-navy pt-6 lg:sticky lg:top-24 lg:row-span-2">
          <dl className="space-y-5">
            <div>
              <dt className="font-sans font-medium text-navy">When</dt>
              <dd><time dateTime={event.startsAt.toISOString()}>{longDate(event.startsAt)}</time><br />{timeRange(event)}</dd>
            </div>
            {event.location && (
              <div>
                <dt className="font-sans font-medium text-navy">Where</dt>
                <dd className="wrap-anywhere">{event.location}</dd>
              </div>
            )}
          </dl>
          {past ? <p className="mt-7 text-muted">This event has ended.</p> : event.rsvpUrl && <p className="mt-7"><Button href={event.rsvpUrl}>RSVP</Button></p>}
          {event.speakers.length > 0 && (
            <section className="mt-10">
              <h2 className="title-md mb-2">{event.speakers.length === 1 ? "Speaker" : "Speakers"}</h2>
              <ul>
                {event.speakers.map((s) => {
                  const card = (
                    <>
                      <Portrait name={s.name} src={s.photoUrl} sizes="72px" className="!text-2xl" />
                      <span className="min-w-0">
                        <span className={speakersOpen ? "ink-link wrap-anywhere" : "wrap-anywhere text-navy"}>{s.name}</span>
                        <span className="block wrap-anywhere text-muted">{role(s)}</span>
                      </span>
                    </>
                  );
                  return (
                    <li key={s.id}>
                      {speakersOpen ? <Link href={`/speakers#s-${s.id}`} className={row}>{card}</Link> : <div className={row}>{card}</div>}
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
        </div>
        {event.description && <Prose text={event.description} className="text-lg lg:col-start-1" />}
      </div>
    </article>
  );
}
