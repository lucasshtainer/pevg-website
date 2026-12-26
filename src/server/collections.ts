import "server-only";
import { randomUUID } from "node:crypto";
import { eq, inArray, max, sql } from "drizzle-orm";
import { z } from "zod";
import { atomic, getDb } from "@/db";
import { boardMembers, events, eventSpeakers, speakers } from "@/db/schema";
import { boardInput, eventInput, speakerInput } from "@/lib/content";
import { fromNewYork } from "@/lib/time";
import { UserError } from "./api";
import { getStorage } from "./storage";

export const collectionNames = ["board", "speakers", "events"] as const;
export type CollectionName = (typeof collectionNames)[number];

const people = { board: boardMembers, speakers } as const;

export function toCollection(name: string): CollectionName {
  if ((collectionNames as readonly string[]).includes(name)) return name as CollectionName;
  throw new UserError("Not found.", 404);
}

const gone = () => new UserError("This item was deleted, so it could not be saved. Go back to the list.", 404);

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
  const db = await getDb();
  const table = people[name];
  if (id) {
    const [before] = await db.select({ photo: table.photoUrl }).from(table).where(eq(table.id, id));
    if (!before) throw gone();
    await db.update(table).set({ ...values, updatedAt: new Date() }).where(eq(table.id, id));
    if (before.photo !== values.photoUrl) await discard(before.photo);
    return { id };
  }
  const [last] = await db.select({ sort: max(table.sort) }).from(table);
  const created = { id: randomUUID(), ...values, sort: (last?.sort ?? -1) + 1 };
  await (name === "board"
    ? db.insert(boardMembers).values(created as typeof boardMembers.$inferInsert)
    : db.insert(speakers).values(created as typeof speakers.$inferInsert));
  return { id: created.id };
}

const slugify = (title: string) =>
  title
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/, "") || "event";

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
  const values = {
    ...rest,
    startsAt: readTime(startsAt, "startsAt"),
    endsAt: endsAt ? readTime(endsAt, "endsAt") : null,
    updatedAt: new Date(),
  };
  const db = await getDb();
  const wanted = [...new Set(speakerIds)];
  const found = wanted.length
    ? new Set((await db.select({ id: speakers.id }).from(speakers).where(inArray(speakers.id, wanted))).map((s) => s.id))
    : new Set<string>();
  const links = (eventId: string) =>
    wanted.filter((s) => found.has(s)).map((speakerId, sort) => ({ eventId, speakerId, sort }));

  if (id) {
    const [before] = await db.select({ image: events.imageUrl }).from(events).where(eq(events.id, id));
    if (!before) throw gone();
    const next = links(id);
    await atomic((tx) => [
      tx.update(events).set(values).where(eq(events.id, id)),
      tx.delete(eventSpeakers).where(eq(eventSpeakers.eventId, id)),
      ...(next.length ? [tx.insert(eventSpeakers).values(next)] : []),
    ]);
    if (before.image !== values.imageUrl) await discard(before.image);
    return { id };
  }

  const base = slugify(values.title);
  const [taken] = await db.select({ id: events.id }).from(events).where(eq(events.slug, base));
  const newId = randomUUID();
  const next = links(newId);
  await atomic((tx) => [
    tx.insert(events).values({ id: newId, slug: taken ? `${base}-${newId.slice(0, 6)}` : base, ...values }),
    ...(next.length ? [tx.insert(eventSpeakers).values(next)] : []),
  ]);
  return { id: newId };
}

export const save = (name: CollectionName, raw: unknown) => (name === "events" ? saveEvent(raw) : savePerson(name, raw));

export async function remove(name: CollectionName, rawId: unknown) {
  const id = z.uuid("Not found.").parse(rawId);
  const db = await getDb();
  if (name === "events") {
    const [row] = await db.delete(events).where(eq(events.id, id)).returning({ image: events.imageUrl });
    await discard(row?.image);
  } else {
    const table = people[name];
    const [row] = await db.delete(table).where(eq(table.id, id)).returning({ image: table.photoUrl });
    await discard(row?.image);
  }
}

export async function reorder(name: CollectionName, raw: unknown) {
  if (name === "events") throw new UserError("Events are ordered by date.");
  const ids = z.object({ ids: z.array(z.uuid()).min(1).max(500) }).parse(raw).ids;
  const table = people[name];
  const rank = sql.join(
    ids.map((id, i) => sql`when ${table.id} = ${id} then ${i}::int`),
    sql` `,
  );
  // One statement, so the order can never be half saved.
  await (await getDb()).update(table).set({ sort: sql`case ${rank} else ${table.sort} end` }).where(inArray(table.id, ids));
}
