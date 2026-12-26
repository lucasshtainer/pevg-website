import { adminRoute, readJson } from "@/server/api";
import { reorder, toCollection } from "@/server/collections";

export const PUT = adminRoute<{ collection: string }>(async (request, { collection }) =>
  reorder(toCollection(collection), await readJson(request)),
);
