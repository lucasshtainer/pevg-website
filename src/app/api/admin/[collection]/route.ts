import { adminRoute, readJson } from "@/server/api";
import { remove, save, setVisible, toCollection } from "@/server/collections";

type Params = { collection: string };

export const PUT = adminRoute<Params>(async (request, { collection }) => save(toCollection(collection), await readJson(request)));

export const PATCH = adminRoute<Params>(async (request, { collection }) => setVisible(toCollection(collection), await readJson(request)));

export const DELETE = adminRoute<Params>(async (request, { collection }) =>
  remove(toCollection(collection), new URL(request.url).searchParams.get("id")),
);
