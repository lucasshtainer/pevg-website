import { PGlite } from "@electric-sql/pglite";

/** Opens the built-in database. The default 128 MB cache is far more than this site needs on a small server. */
export const openPGlite = (dir: string) =>
  new PGlite(dir, { startParams: [...PGlite.defaultStartParams, "-c", "shared_buffers=8MB"] });
