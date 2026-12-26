// Creates or updates the production tables, then adds placeholders once.
// Runs on every Vercel build and is safe to repeat.
import { existsSync } from "node:fs";
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { migrate } from "drizzle-orm/neon-http/migrator";
import * as schema from "../src/db/schema";
import { seed } from "../src/db/seed";

async function main() {
  if (!process.env.DATABASE_URL && existsSync(".env.local")) process.loadEnvFile(".env.local");
  const url = process.env.DATABASE_URL;
  if (!url) {
    if (process.env.VERCEL) {
      throw new Error("DATABASE_URL is not set. Connect a Neon database to this Vercel project, then redeploy.");
    }
    console.log("DATABASE_URL is not set, so there is nothing to migrate. The local database updates itself.");
    return;
  }
  const db = drizzle(neon(url), { schema });
  await migrate(db, { migrationsFolder: "drizzle" });
  await seed({
    db,
    async atomic(build) {
      const [first, ...rest] = build(db);
      if (first) await db.batch([first, ...rest]);
    },
  });
  console.log("Database is ready.");
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
