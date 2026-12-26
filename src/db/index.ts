import { mkdirSync } from "node:fs";
import path from "node:path";
import { neon } from "@neondatabase/serverless";
import type { BatchItem } from "drizzle-orm/batch";
import { drizzle as drizzleNeon, type NeonHttpDatabase } from "drizzle-orm/neon-http";
import type { PgliteDatabase } from "drizzle-orm/pglite";
import * as schema from "./schema";

/** Neon and PGlite share one schema and one query API, so the app only sees this type. */
export type Db = NeonHttpDatabase<typeof schema>;
type Query = BatchItem<"pg">;
type Handle = { db: Db; atomic: (build: (db: Db) => Query[]) => Promise<void> };

// Kept on globalThis because PGlite allows one open connection per folder
// and the dev server reloads modules.
const store = globalThis as unknown as { __pevgDb?: Promise<Handle> };

function openNeon(url: string): Handle {
  const db = drizzleNeon(neon(url), { schema });
  return {
    db,
    // Neon runs a batch as a single transaction.
    async atomic(build) {
      const [first, ...rest] = build(db);
      if (first) await db.batch([first, ...rest]);
    },
  };
}

async function openLocal(): Promise<Handle> {
  const [{ PGlite }, { drizzle }, { migrate }, { seed }] = await Promise.all([
    import("@electric-sql/pglite"),
    import("drizzle-orm/pglite"),
    import("drizzle-orm/pglite/migrator"),
    import("./seed"),
  ]);
  const dir = path.join(process.cwd(), ".data", "db");
  mkdirSync(dir, { recursive: true });
  const local: PgliteDatabase<typeof schema> = drizzle(new PGlite(dir), { schema });
  await migrate(local, { migrationsFolder: path.join(process.cwd(), "drizzle") });
  const db = local as unknown as Db;
  const handle: Handle = {
    db,
    atomic: (build) =>
      local.transaction(async (tx) => {
        for (const query of build(tx as unknown as Db)) await query;
      }),
  };
  await seed(handle);
  return handle;
}

function open(): Promise<Handle> {
  if (!store.__pevgDb) {
    const url = process.env.DATABASE_URL;
    if (!url && (process.env.VERCEL || process.env.RENDER)) {
      throw new Error("DATABASE_URL is not set. Add the address of a Neon database to this host's environment variables.");
    }
    store.__pevgDb = url ? Promise.resolve(openNeon(url)) : openLocal();
    store.__pevgDb.catch(() => (store.__pevgDb = undefined));
  }
  return store.__pevgDb;
}

export const getDb = async () => (await open()).db;

/** Runs every query in one transaction: all of them apply, or none do. */
export const atomic = async (build: (db: Db) => Query[]) => (await open()).atomic(build);

export type { Handle };
