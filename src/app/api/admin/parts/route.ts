import { sql } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { settings } from "@/db/schema";
import { type TeamPart, teamParts } from "@/lib/tabs";
import { adminRoute, readJson } from "@/server/api";
import { PARTS_KEY } from "@/server/data";

/** Shows or hides one part of the Team page. */
export const PATCH = adminRoute(async (request) => {
  const { id, visible } = z.object({ id: z.enum(Object.keys(teamParts) as [TeamPart, ...TeamPart[]]), visible: z.boolean() }).parse(await readJson(request));
  // Changes one part inside the row, so two people hiding different parts never undo each other.
  await (await getDb())
    .insert(settings)
    .values({ key: PARTS_KEY, value: { [id]: visible } })
    .onConflictDoUpdate({ target: settings.key, set: { value: sql`${settings.value} || excluded.value`, updatedAt: new Date() } });
});
