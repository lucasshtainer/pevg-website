import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { settings } from "@/db/schema";
import { type SectionKey, sections } from "@/lib/content";
import { adminRoute, conflict, readJson, UserError } from "@/server/api";
import { sameVersion } from "@/server/collections";

const envelope = z.object({ version: z.iso.datetime().optional() });

export const PUT = adminRoute<{ section: string }>(async (request, { section }) => {
  if (!Object.hasOwn(sections, section)) throw new UserError("Not found.", 404);
  const raw = await readJson(request);
  const value = sections[section as SectionKey].parse(raw);
  const { version } = envelope.parse(raw);
  const updatedAt = new Date();
  const db = await getDb();
  const done = version
    ? await db
        .update(settings)
        .set({ value, updatedAt })
        .where(and(eq(settings.key, section), sameVersion(settings.updatedAt, version)))
        .returning({ key: settings.key })
    : await db.insert(settings).values({ key: section, value, updatedAt }).onConflictDoNothing().returning({ key: settings.key });
  if (!done.length) throw conflict();
  return { version: updatedAt.toISOString() };
});
