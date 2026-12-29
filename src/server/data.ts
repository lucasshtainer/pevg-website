import "server-only";
import { asc, desc } from "drizzle-orm";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { getDb } from "@/db";
import { boardMembers, events, eventSpeakers, settings, speakers, tabs } from "@/db/schema";
import { type Block, type Content, defaultContent, type SectionKey, sections, tabInput } from "@/lib/content";
import type { Art, BuiltIn, TeamKey, TeamPart, Tone } from "@/lib/tabs";
import { isPast } from "@/lib/time";

// Read helpers. cache() removes repeat queries within one page view only,
// so a saved change is always visible on the next load.

export type BoardMember = typeof boardMembers.$inferSelect;
export type Speaker = typeof speakers.$inferSelect;
export type EventRow = typeof events.$inferSelect;
export type EventWithSpeakers = EventRow & { speakers: Speaker[] };

export type Tab = Omit<typeof tabs.$inferSelect, "tone" | "art" | "blocks" | "kind"> & { kind: BuiltIn | "page"; tone: Tone; art: Art; blocks: Block[] };

export const getTabs = cache(async (): Promise<Tab[]> => {
  const rows = await (await getDb()).select().from(tabs).orderBy(asc(tabs.sort), asc(tabs.createdAt));
  const { tone, art, blocks } = tabInput.shape;
  return rows.map((r) => ({
    ...r,
    kind: r.kind as Tab["kind"],
    tone: tone.catch("blue").parse(r.tone),
    art: art.catch("none").parse(r.art),
    blocks: blocks.catch([]).parse(r.blocks),
  }));
});
export const getVisibleTabs = async () => (await getTabs()).filter((t) => t.visible);

/** The tab of a built-in page, or undefined while it is hidden. */
export const getOpenTab = async (kind: BuiltIn) => (await getVisibleTabs()).find((t) => t.kind === kind);

/** For built-in pages: the tab, or the "not found" page while it is hidden. */
export async function requireTab(kind: BuiltIn): Promise<Tab> {
  return (await getOpenTab(kind)) ?? notFound();
}

export async function tabMetadata(kind: BuiltIn, description: string): Promise<Metadata> {
  const tab = await getOpenTab(kind);
  if (!tab) return { title: "Page not found" };
  return { title: tab.heading || tab.label, description, alternates: { canonical: `/${tab.slug}` } };
}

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

/** The settings row that keeps which parts of the Team page show. It is apart from their content, so hiding one never clashes with an edit. */
export const PARTS_KEY = "teamParts";
export const getTeamParts = cache(async (): Promise<Record<TeamPart, boolean>> => {
  const [rows, { founders, operating }] = await Promise.all([getSettings(), getContent()]);
  const saved = (rows.find((r) => r.key === PARTS_KEY)?.value ?? {}) as Partial<Record<TeamPart, boolean>>;
  // These two had a switch of their own before.
  return { board: true, analysts: true, founders: founders.visible, operating: operating.visible, ...saved };
});

export const getBoard = cache(async () =>
  (await getDb()).select().from(boardMembers).orderBy(asc(boardMembers.sort), asc(boardMembers.createdAt)),
);
/** Public lists are empty while their tab is hidden, so nothing links to a page that is not there. */
export const getVisibleTeam = async (team: TeamKey) =>
  (await getOpenTab("board")) && (await getTeamParts())[team] ? (await getBoard()).filter((m) => m.visible && m.team === team) : [];

export const getSpeakers = cache(async () =>
  (await getDb()).select().from(speakers).orderBy(asc(speakers.sort), asc(speakers.createdAt)),
);
export const getVisibleSpeakers = async () => ((await getOpenTab("speakers")) ? (await getSpeakers()).filter((s) => s.visible) : []);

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
  const open = await getOpenTab("events");
  const all = (open ? await getEvents() : [])
    .filter((e) => e.published)
    .map((e) => ({ ...e, speakers: e.speakers.filter((s) => s.visible) }));
  const now = new Date();
  return {
    all,
    upcoming: all.filter((e) => !isPast(e, now)).reverse(),
    past: all.filter((e) => isPast(e, now)),
  };
});
