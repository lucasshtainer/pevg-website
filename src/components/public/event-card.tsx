import Image from "next/image";
import Link from "next/link";
import { dayNumber, longDate, monthName, shortDate, timeRange, weekday } from "@/lib/time";
import type { EventWithSpeakers } from "@/server/data";
import { Arrow } from "./ui";

/** A large date stands in for the picture when an event has none. */
export function EventArt({ event, sizes, className = "" }: { event: EventWithSpeakers; sizes: string; className?: string }) {
  if (event.imageUrl) {
    return (
      <div className={`relative aspect-video overflow-hidden bg-columbia ${className}`}>
        <Image src={event.imageUrl} alt="" fill sizes={sizes} className="object-cover" draggable={false} />
      </div>
    );
  }
  return (
    <div className={`flex aspect-video flex-col justify-between bg-columbia p-5 font-sans text-navy sm:p-7 ${className}`} aria-hidden="true">
      <span className="text-lg font-medium">{weekday(event.startsAt)}</span>
      <span className="flex items-end justify-between leading-none">
        <span className="text-[clamp(1.75rem,1rem+2.6vw,3rem)] font-medium tracking-[-0.03em]">{monthName(event.startsAt)}</span>
        <span className="text-[clamp(5rem,3rem+7vw,9.5rem)] leading-[0.72] font-medium tracking-[-0.06em]">{dayNumber(event.startsAt)}</span>
      </span>
    </div>
  );
}

/** Used in the home page carousel. */
export function EventCard({ event }: { event: EventWithSpeakers }) {
  return (
    <article className="group flex w-full flex-col border border-navy/25 bg-white">
      <EventArt event={event} sizes="(min-width: 1024px) 44rem, 90vw" />
      <div className="flex flex-1 flex-col p-5 sm:p-7">
        <h3 className="title-md break-words">{event.title}</h3>
        <p className="mt-2">
          <time dateTime={event.startsAt.toISOString()}>{longDate(event.startsAt)}</time>, {timeRange(event)}
        </p>
        {event.location && <p className="break-words text-muted">{event.location}</p>}
        <p className="mt-auto pt-5">
          <Link href={`/events/${event.slug}`} draggable={false} className="ink-link py-1">
            Event details<span className="sr-only">: {event.title}</span>
          </Link>
        </p>
      </div>
    </article>
  );
}

/** One line in the list of events. */
export function EventRow({ event }: { event: EventWithSpeakers }) {
  return (
    <li>
      <Link href={`/events/${event.slug}`} className="group grid items-start gap-x-8 gap-y-1 border-t border-line py-6 md:grid-cols-[11rem_1fr_auto]">
        <span className="font-sans font-medium text-navy">
          <time dateTime={event.startsAt.toISOString()}>{shortDate(event.startsAt)}</time>
        </span>
        <span className="min-w-0">
          <span className="title-md block break-words group-hover:text-mid">{event.title}</span>
          <span className="mt-1 block break-words text-muted">{[timeRange(event), event.location].filter(Boolean).join(", ")}</span>
          {event.speakers.length > 0 && <span className="mt-1 block break-words">With {event.speakers.map((s) => s.name).join(", ")}</span>}
        </span>
        <Arrow className="mt-3 hidden text-navy md:block" />
      </Link>
    </li>
  );
}
