// All event times are entered and shown in New York time and stored in UTC.
export const ZONE = "America/New_York";

const parts = new Intl.DateTimeFormat("en-CA", {
  timeZone: ZONE,
  hourCycle: "h23",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
});

/** A date as "YYYY-MM-DDTHH:mm" on a New York clock, the format of a datetime-local input. */
export function toNewYork(date: Date): string {
  const p = Object.fromEntries(parts.formatToParts(date).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
}

/** Reads "YYYY-MM-DDTHH:mm" as New York time. Null if that time does not exist (bad date or clock change). */
export function fromNewYork(local: string): Date | null {
  const wanted = Date.parse(`${local}:00Z`);
  if (Number.isNaN(wanted)) return null;
  for (const offset of [4, 5]) {
    const guess = new Date(wanted + offset * 3_600_000);
    if (toNewYork(guess) === local) return guess;
  }
  return null;
}

type Timed = { startsAt: Date; endsAt: Date | null };

/** An event is past once it ends. With no end time, it is past when its New York day is over. */
export function isPast(event: Timed, now = new Date()): boolean {
  if (event.endsAt) return event.endsAt <= now;
  return toNewYork(event.startsAt).slice(0, 10) < toNewYork(now).slice(0, 10);
}

const fmt = (options: Intl.DateTimeFormatOptions) => {
  const f = new Intl.DateTimeFormat("en-US", { timeZone: ZONE, ...options });
  return (d: Date) => f.format(d);
};
export const longDate = fmt({ weekday: "long", month: "long", day: "numeric", year: "numeric" });
export const shortDate = fmt({ month: "short", day: "numeric", year: "numeric" });
export const monthName = fmt({ month: "long" });
export const dayNumber = fmt({ day: "numeric" });
export const weekday = fmt({ weekday: "long" });
const clock = fmt({ hour: "numeric", minute: "2-digit" });

export function timeRange({ startsAt, endsAt }: Timed): string {
  if (!endsAt) return `${clock(startsAt)} ET`;
  const sameDay = toNewYork(startsAt).slice(0, 10) === toNewYork(endsAt).slice(0, 10);
  return `${clock(startsAt)} to ${sameDay ? "" : `${shortDate(endsAt)}, `}${clock(endsAt)} ET`;
}
