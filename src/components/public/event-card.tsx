import Image from "next/image";
import Link from "next/link";
import { dayNumber, longDate, monthName, shortDate, timeRange, weekday } from "@/lib/time";
import type { EventWithSpeakers } from "@/server/data";
import { Rosette } from "./rosette";
import { Arrow } from "./ui";

const monthYear = (d: Date) => shortDate(d).split(/ \d+, /);

/** The date as an engraved seal stands in for the picture when an event has none. */
export function EventArt({ event, sizes, className = "" }: { event: EventWithSpeakers; sizes: string; className?: string }) {
  if (event.imageUrl) {
    return (
      <div className={`relative aspect-video overflow-hidden bg-columbia ${className}`}>
        <Image src={event.imageUrl} alt="" fill sizes={sizes} className="object-cover" draggable={false} />
      </div>
    );
  }
  return (
    <div className={`event-art relative isolate aspect-video overflow-hidden bg-columbia font-sans text-navy ${className}`} aria-hidden="true">
      <Rosette from={event.title + event.slug} className="absolute top-1/2 right-[-4%] -z-10 h-[128%] -translate-y-1/2 opacity-65" />
      <span className="absolute top-1/2 right-[-4%] flex aspect-square h-[128%] -translate-y-1/2 items-center justify-center text-[clamp(3.5rem,15cqw,9rem)] leading-none font-medium tracking-[-0.06em]">
        {dayNumber(event.startsAt)}
      </span>
      <span className="absolute inset-y-0 left-0 flex flex-col justify-between p-5 sm:p-8">
        <span className="text-lg font-medium">{weekday(event.startsAt)}</span>
        <span className="text-[clamp(1.5rem,7cqw,3.75rem)] leading-none font-medium tracking-[-0.035em]">{monthName(event.startsAt)}</span>
      </span>
    </div>
  );
}

/** Used in the home page carousel. */
export function EventCard({ event }: { event: EventWithSpeakers }) {
  return (
    <article className="group flex w-full flex-col border border-navy/30 bg-white">
      <EventArt event={event} sizes="(min-width: 1024px) 44rem, 90vw" />
      <div className="flex flex-1 flex-col p-5 sm:p-8">
        <h3 className="title-card wrap-anywhere">{event.title}</h3>
        <p className="mt-2">
          <time dateTime={event.startsAt.toISOString()}>{longDate(event.startsAt)}</time>, {timeRange(event)}
        </p>
        {event.location && <p className="wrap-anywhere text-muted">{event.location}</p>}
        <p className="mt-auto pt-5">
          <Link href={`/events/${event.slug}`} draggable={false} className="ink-link py-1">
            Event details<span className="sr-only">: {event.title}</span>
          </Link>
        </p>
      </div>
    </article>
  );
}

/** One line in the list of events. The color fills it from the edge the pointer came in by. */
export function EventRow({ event }: { event: EventWithSpeakers }) {
  return (
    <li>
      <Link href={`/events/${event.slug}`} className="row group grid grid-cols-[4.25rem_1fr] items-start gap-x-5 gap-y-1 border-t border-navy/25 py-7 sm:grid-cols-[9.5rem_1fr_auto] sm:gap-x-8 sm:py-9">
        <time dateTime={event.startsAt.toISOString()} className="font-sans font-medium text-navy sm:flex sm:items-start sm:gap-3">
          <span className="block text-[3.25rem] leading-[0.8] tracking-[-0.05em] tabular-nums sm:min-w-[2ch] sm:text-[4rem]">{dayNumber(event.startsAt)}</span>
          <span className="mt-3 block text-[0.9375rem] leading-tight sm:mt-0">{monthYear(event.startsAt).map((x) => <span key={x} className="block">{x} </span>)}</span>
        </time>
        <span className="row-shift min-w-0">
          <span className="title-card block wrap-anywhere">{event.title}</span>
          <span className="mt-2 block wrap-anywhere text-muted">{[timeRange(event), event.location].filter(Boolean).join(", ")}</span>
          {event.speakers.length > 0 && <span className="mt-1 block wrap-anywhere">With {event.speakers.map((s) => s.name).join(", ")}</span>}
        </span>
        <span className="arrows mt-3 hidden text-navy sm:grid" aria-hidden="true"><Arrow /><Arrow /></span>
      </Link>
    </li>
  );
}
