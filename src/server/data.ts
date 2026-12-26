import "server-only";
import { asc, desc } from "drizzle-orm";
import { cache } from "react";
import { getDb } from "@/db";
import { boardMembers, events, eventSpeakers, settings, speakers } from "@/db/schema";
import { type Content, defaultContent, type SectionKey, sections } from "@/lib/content";
import { isPast } from "@/lib/time";

// Read helpers. cache() removes repeat queries within one page view only,
// so a saved change is always visible on the next load.

export type BoardMember = typeof boardMembers.$inferSelect;
export type Speaker = typeof speakers.$inferSelect;
export type EventRow = typeof events.$inferSelect;
export type EventWithSpeakers = EventRow & { speakers: Speaker[] };

const getSettings = cache(async () => (await getDb()).select().from(settings));

/** When a section was last saved. The edit form sends it back so newer work is never overwritten. */
export const getSectionVersion = async (key: SectionKey) =>
  (await getSettings()).find((r) => r.key === key)?.updatedAt.toISOString();

export const getContent = cache(async (): Promise<Content> => {
  const rows = await getSettings();
  const saved = new Map(rows.map((r) => [r.key, r.value]));
  const entries = (Object.keys(sections) as SectionKey[]).map((key) => {
    const value = saved.get(key);
    // Fields added in a later version fall back to their default.
    const merged = value && typeof value === "object" ? { ...defaultContent[key], ...value } : defaultContent[key];
    const parsed = sections[key].safeParse(merged);
    return [key, parsed.success ? parsed.data : defaultContent[key]];
  });
  return Object.fromEntries(entries) as Content;
});

export const getBoard = cache(async () =>
  (await getDb()).select().from(boardMembers).orderBy(asc(boardMembers.sort), asc(boardMembers.createdAt)),
);
export const getVisibleBoard = async () => (await getBoard()).filter((m) => m.visible);

export const getSpeakers = cache(async () =>
  (await getDb()).select().from(speakers).orderBy(asc(speakers.sort), asc(speakers.createdAt)),
);
export const getVisibleSpeakers = async () => (await getSpeakers()).filter((s) => s.visible);

const getLinks = cache(async () => (await getDb()).select().from(eventSpeakers).orderBy(asc(eventSpeakers.sort)));

export const getEvents = cache(async (): Promise<EventWithSpeakers[]> => {
  const db = await getDb();
  const [rows, links, people] = await Promise.all([
    db.select().from(events).orderBy(desc(events.startsAt)),
    getLinks(),
    getSpeakers(),
  ]);
  const byId = new Map(people.map((p) => [p.id, p]));
  return rows.map((event) => ({
    ...event,
    speakers: links.filter((l) => l.eventId === event.id).flatMap((l) => byId.get(l.speakerId) ?? []),
  }));
});

/** Published events, with hidden speakers removed. */
export const getPublicEvents = cache(async () => {
  const all = (await getEvents())
    .filter((e) => e.published)
    .map((e) => ({ ...e, speakers: e.speakers.filter((s) => s.visible) }));
  const now = new Date();
  return {
    all,
    upcoming: all.filter((e) => !isPast(e, now)).reverse(),
    past: all.filter((e) => isPast(e, now)),
  };
});
