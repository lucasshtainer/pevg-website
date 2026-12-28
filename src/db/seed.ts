import { randomUUID } from "node:crypto";
import { count } from "drizzle-orm";
import { defaultContent } from "../lib/content";
import { builtInTabs } from "../lib/tabs";
import type { Handle } from "./index";
import { boardMembers, events, eventSpeakers, seedMarks, settings, speakers, tabs } from "./schema";

const DAY = 86_400_000;

/**
 * Adds clearly marked placeholders to an empty site.
 *
 * Safe to run any number of times. Each set is added once and recorded in
 * seed_marks, so edits are never overwritten and deleted placeholders stay deleted.
 */
export async function seed({ db, atomic }: Handle) {
  const done = new Set((await db.select().from(seedMarks)).map((row) => row.key));

  if (!done.has("settings")) {
    await atomic((tx) => [
      tx
        .insert(settings)
        .values(Object.entries(defaultContent).map(([key, value]) => ({ key, value })))
        .onConflictDoNothing(),
      tx.insert(seedMarks).values({ key: "settings" }).onConflictDoNothing(),
    ]);
  }

  if (!done.has("tabs")) {
    await atomic((tx) => [
      tx
        .insert(tabs)
        .values(builtInTabs.map(({ kind, slug, label, art }, sort) => ({ id: randomUUID(), kind, slug, label, art, sort })))
        .onConflictDoNothing(),
      tx.insert(seedMarks).values({ key: "tabs" }).onConflictDoNothing(),
    ]);
  }

  if (!done.has("board")) {
    const [row] = await db.select({ n: count() }).from(boardMembers);
    const roles = ["President", "Vice President", "Head of Private Equity", "Head of Venture Capital", "Head of Events", "Treasurer"];
    await atomic((tx) => [
      ...(row?.n
        ? []
        : [
            tx.insert(boardMembers).values(
              roles.map((position, sort) => ({
                id: randomUUID(),
                name: "Board Member Name",
                position,
                school: "[School]",
                classYear: "[Year]",
                sort,
              })),
            ),
          ]),
      tx.insert(seedMarks).values({ key: "board" }).onConflictDoNothing(),
    ]);
  }

  if (!done.has("program")) {
    const [s] = await db.select({ n: count() }).from(speakers);
    const [e] = await db.select({ n: count() }).from(events);
    const people = [0, 1, 2].map((sort) => ({
      id: randomUUID(),
      name: "Speaker Name",
      title: "[Title]",
      firm: "[Firm]",
      bio: "[Add a short speaker bio]",
      featured: true,
      sort,
    }));
    // 23:00 UTC is early evening in New York all year.
    const at = (days: number, hour = 23) => {
      const d = new Date(Date.now() + days * DAY);
      d.setUTCHours(hour, 0, 0, 0);
      return d;
    };
    const program = [
      { n: 1, days: 30 },
      { n: 2, days: 44 },
      { n: 3, days: 58 },
      { n: 4, days: -21 },
    ].map(({ n, days }) => ({
      id: randomUUID(),
      slug: `placeholder-event-${n}`,
      title: `[Event title ${n}]`,
      startsAt: at(days),
      endsAt: new Date(at(days).getTime() + 90 * 60_000),
      location: "[Location]",
      description: "[Add a description of this event]",
      published: true,
    }));
    await atomic((tx) => [
      ...(s?.n || e?.n
        ? []
        : [
            tx.insert(speakers).values(people),
            tx.insert(events).values(program),
            tx.insert(eventSpeakers).values([
              { eventId: program[0]!.id, speakerId: people[0]!.id, sort: 0 },
              { eventId: program[1]!.id, speakerId: people[1]!.id, sort: 0 },
              { eventId: program[3]!.id, speakerId: people[2]!.id, sort: 0 },
            ]),
          ]),
      tx.insert(seedMarks).values({ key: "program" }).onConflictDoNothing(),
    ]);
  }
}
