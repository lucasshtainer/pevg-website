import { getDb } from "@/db";
import { settings } from "@/db/schema";
import { type SectionKey, sections } from "@/lib/content";
import { adminRoute, readJson, UserError } from "@/server/api";

export const PUT = adminRoute<{ section: string }>(async (request, { section }) => {
  if (!Object.hasOwn(sections, section)) throw new UserError("Not found.", 404);
  const value = sections[section as SectionKey].parse(await readJson(request));
  const updatedAt = new Date();
  await (await getDb())
    .insert(settings)
    .values({ key: section, value, updatedAt })
    .onConflictDoUpdate({ target: settings.key, set: { value, updatedAt } });
});
