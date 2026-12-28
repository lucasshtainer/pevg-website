import "server-only";
import { randomUUID } from "node:crypto";
import { and, eq, inArray, max, sql } from "drizzle-orm";
import type { PgColumn } from "drizzle-orm/pg-core";
import { z } from "zod";
import { atomic, getDb } from "@/db";
import { boardMembers, events, eventSpeakers, speakers, tabs } from "@/db/schema";
import { type Block, boardInput, eventInput, speakerInput, tabInput } from "@/lib/content";
import { takenSlugs } from "@/lib/tabs";
import { fromNewYork } from "@/lib/time";
import { conflict, UserError } from "./api";
import { getStorage } from "./storage";

export const collectionNames = ["board", "speakers", "events", "tabs"] as const;
export type CollectionName = (typeof collectionNames)[number];

const people = { board: boardMembers, speakers } as const;
const ordered = { ...people, tabs } as const;
const MAX_TABS = 14;

export function toCollection(name: string): CollectionName {
  if ((collectionNames as readonly string[]).includes(name)) return name as CollectionName;
  throw new UserError("Not found.", 404);
}

const gone = () => new UserError("This item was deleted, so it could not be saved. Go back to the list.", 404);

/** What every save sends along with the fields. */
const envelope = z.object({
  /** When the form's copy was last saved. Stops an old copy from replacing newer work. */
  version: z.iso.datetime().optional(),
  /** Chosen by the form, so sending the same new item twice adds it once. */
  createId: z.uuid().optional(),
});

/** Postgres keeps microseconds and JavaScript does not, so compare milliseconds. */
export const sameVersion = (column: PgColumn, version: string) =>
  sql`date_trunc('milliseconds', ${column}) = ${version}::timestamptz`;

function hasCode(error: unknown, code: string): boolean {
  if (!error || typeof error !== "object") return false;
  const e = error as { code?: unknown; cause?: unknown };
  return e.code === code || hasCode(e.cause, code);
}

/** The old photo goes only after the new data is saved. A failed cleanup never fails the save. */
async function discard(url: string | undefined) {
  if (!url) return;
  try {
    await getStorage().remove(url);
  } catch (error) {
    console.error("Could not remove an old image", error);
  }
}

async function savePerson(name: "board" | "speakers", raw: unknown) {
  const { id, ...values } = name === "board" ? boardInput.parse(raw) : speakerInput.parse(raw);
  const { version, createId } = envelope.parse(raw);
  const updatedAt = new Date();
  const db = await getDb();
  const table = people[name];
  if (id) {
    const [before] = await db.select({ photo: table.photoUrl }).from(table).where(eq(table.id, id));
    if (!before) throw gone();
    if (!version) throw conflict();
    const done = await db
      .update(table)
      .set({ ...values, updatedAt })
      .where(and(eq(table.id, id), sameVersion(table.updatedAt, version)))
      .returning({ id: table.id });
    if (!done.length) throw conflict();
    if (before.photo !== values.photoUrl) await discard(before.photo);
    return { id, version: updatedAt.toISOString() };
  }
  const [last] = await db.select({ sort: max(table.sort) }).from(table);
  const created = { id: createId ?? randomUUID(), ...values, updatedAt, sort: (last?.sort ?? -1) + 1 };
  const again = { target: table.id, set: { ...values, updatedAt } };
  await (name === "board"
    ? db.insert(boardMembers).values(created as typeof boardMembers.$inferInsert).onConflictDoUpdate(again)
    : db.insert(speakers).values(created as typeof speakers.$inferInsert).onConflictDoUpdate(again));
  return { id: created.id, version: updatedAt.toISOString() };
}

const slugify = (title: string, fallback = "event") =>
  title
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/, "") || fallback;

function readTime(local: string, field: string) {
  const date = fromNewYork(local);
  if (!date) {
    throw new UserError("Nothing was saved. Fix the marked fields and save again.", 422, {
      [field]: "That time does not exist in New York. Check the date and time.",
    });
  }
  return date;
}

async function saveEvent(raw: unknown) {
  const { id, speakerIds, startsAt, endsAt, ...rest } = eventInput.parse(raw);
  const { version, createId } = envelope.parse(raw);
  const updatedAt = new Date();
  const values = {
    ...rest,
    startsAt: readTime(startsAt, "startsAt"),
    endsAt: endsAt ? readTime(endsAt, "endsAt") : null,
    updatedAt,
  };
  const db = await getDb();
  const wanted = [...new Set(speakerIds)];
  const found = wanted.length
    ? new Set((await db.select({ id: speakers.id }).from(speakers).where(inArray(speakers.id, wanted))).map((s) => s.id))
    : new Set<string>();
  const eventId = id ?? createId ?? randomUUID();
  const links = wanted.filter((s) => found.has(s)).map((speakerId, sort) => ({ eventId, speakerId, sort }));
  const relink = (tx: typeof db) => [
    tx.delete(eventSpeakers).where(eq(eventSpeakers.eventId, eventId)),
    ...(links.length ? [tx.insert(eventSpeakers).values(links)] : []),
  ];
  const result = { id: eventId, version: updatedAt.toISOString() };

  const base = slugify(values.title);
  const [taken] = await db.select({ id: events.id }).from(events).where(eq(events.slug, base));
  const spare = `${base}-${eventId.slice(0, 6)}`;
  const slug = taken && taken.id !== eventId ? spare : base;
  /** Another event can take the address between the check above and the save. */
  const withSlug = async (run: (slug: string) => Promise<void>) => {
    try {
      await run(slug);
    } catch (error) {
      if (!hasCode(error, "23505") || slug === spare) throw error;
      await run(spare);
    }
  };

  if (id) {
    const [before] = await db.select({ image: events.imageUrl, slug: events.slug }).from(events).where(eq(events.id, id));
    if (!before) throw gone();
    if (!version) throw conflict();
    // Addresses stay the same when a title changes, so shared links keep working.
    // Placeholders are the exception: nobody has shared those.
    const renamed = before.slug.startsWith("placeholder-event-");
    try {
      await withSlug((s) =>
        atomic((tx) => [
          // Locks the row, and divides by zero to cancel everything if the copy is out of date.
          tx.execute(
            sql`select 1 / count(*) from (select 1 from ${events} where ${events.id} = ${id} and ${sameVersion(events.updatedAt, version)} for update) as current`,
          ),
          tx.update(events).set({ ...values, ...(renamed ? { slug: s } : {}) }).where(eq(events.id, id)),
          ...relink(tx),
        ]),
      );
    } catch (error) {
      if (hasCode(error, "22012")) throw conflict();
      throw error;
    }
    if (before.image !== values.imageUrl) await discard(before.image);
    return result;
  }

  await withSlug((s) =>
    atomic((tx) => [
      tx.insert(events).values({ id: eventId, slug: s, ...values }).onConflictDoUpdate({ target: events.id, set: values }),
      ...relink(tx),
    ]),
  );
  return result;
}

const tabImages = (tab: { imageUrl: string; blocks: unknown }) => [
  tab.imageUrl,
  ...((tab.blocks as Block[] | null) ?? []).flatMap((b) => [b.imageUrl, ...b.people.map((p) => p.photoUrl)]),
];

async function saveTab(raw: unknown) {
  const { id, ...values } = tabInput.parse(raw);
  const { version, createId } = envelope.parse(raw);
  const updatedAt = new Date();
  const db = await getDb();
  if (id) {
    const [before] = await db.select().from(tabs).where(eq(tabs.id, id));
    if (!before) throw gone();
    if (!version) throw conflict();
    const done = await db
      .update(tabs)
      // Built-in pages have their own content, so they never carry sections.
      .set({ ...values, blocks: before.kind === "page" ? values.blocks : [], updatedAt })
      .where(and(eq(tabs.id, id), sameVersion(tabs.updatedAt, version)))
      .returning({ id: tabs.id });
    if (!done.length) throw conflict();
    const kept = new Set(tabImages(values));
    for (const url of new Set(tabImages(before))) if (!kept.has(url)) await discard(url);
    return { id, version: updatedAt.toISOString() };
  }
  const rows = await db.select({ id: tabs.id, slug: tabs.slug, sort: tabs.sort }).from(tabs);
  const newId = createId ?? randomUUID();
  const again = rows.find((r) => r.id === newId);
  if (!again && rows.length >= MAX_TABS) throw new UserError(`The site can have at most ${MAX_TABS} tabs. Delete one first.`);
  const base = slugify(values.label, "page");
  const taken = new Set([...takenSlugs, ...rows.map((r) => r.slug)]);
  const slug = again?.slug ?? (taken.has(base) ? `${base}-${newId.slice(0, 6)}` : base);
  await db
    .insert(tabs)
    .values({ id: newId, kind: "page", slug, ...values, sort: Math.max(-1, ...rows.map((r) => r.sort)) + 1, updatedAt })
    .onConflictDoUpdate({ target: tabs.id, set: { ...values, updatedAt } });
  return { id: newId, version: updatedAt.toISOString() };
}

export const save = (name: CollectionName, raw: unknown) =>
  name === "events" ? saveEvent(raw) : name === "tabs" ? saveTab(raw) : savePerson(name, raw);

/** Hides something on the site, or shows it again. Everything about it is kept. */
export async function setVisible(name: CollectionName, raw: unknown) {
  const { id, visible } = z.object({ id: z.uuid(), visible: z.boolean() }).parse(raw);
  const db = await getDb();
  const updatedAt = new Date();
  const done =
    name === "events"
      ? await db.update(events).set({ published: visible, updatedAt }).where(eq(events.id, id)).returning({ id: events.id })
      : await db.update(ordered[name]).set({ visible, updatedAt }).where(eq(ordered[name].id, id)).returning({ id: ordered[name].id });
  if (!done.length) throw gone();
}

export async function remove(name: CollectionName, rawId: unknown) {
  const id = z.uuid("Not found.").parse(rawId);
  const db = await getDb();
  if (name === "events") {
    const [row] = await db.delete(events).where(eq(events.id, id)).returning({ image: events.imageUrl });
    await discard(row?.image);
  } else if (name === "tabs") {
    const [row] = await db.delete(tabs).where(and(eq(tabs.id, id), eq(tabs.kind, "page"))).returning();
    if (!row && (await db.select({ id: tabs.id }).from(tabs).where(eq(tabs.id, id))).length) {
      throw new UserError("This page is part of the site and cannot be deleted. You can hide it instead.");
    }
    if (row) for (const url of new Set(tabImages(row))) await discard(url);
  } else {
    const table = people[name];
    const [row] = await db.delete(table).where(eq(table.id, id)).returning({ image: table.photoUrl });
    await discard(row?.image);
  }
}

export async function reorder(name: CollectionName, raw: unknown) {
  if (name === "events") throw new UserError("Events are ordered by date.");
  const ids = z.object({ ids: z.array(z.uuid()).min(1).max(500) }).parse(raw).ids;
  const table = ordered[name];
  const rank = sql.join(
    ids.map((id, i) => sql`when ${table.id} = ${id} then ${i}::int`),
    sql` `,
  );
  // One statement, so the order can never be half saved.
  await (await getDb()).update(table).set({ sort: sql`case ${rank} else ${table.sort} end` }).where(inArray(table.id, ids));
}
