// Creates or updates the production tables, then adds placeholders once.
// Runs on every Vercel build and every Render start, and is safe to repeat.
import { existsSync } from "node:fs";
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { migrate } from "drizzle-orm/neon-http/migrator";
import * as schema from "../src/db/schema";
import { assertLastingStorage, dataDir, NoDiskError } from "../src/lib/data-dir";
import { seed } from "../src/db/seed";

async function main() {
  if (!process.env.DATABASE_URL && existsSync(".env.local")) process.loadEnvFile(".env.local");
  const url = process.env.DATABASE_URL;
  if (!url) {
    assertLastingStorage();
    console.log(`Using the built-in database in ${dataDir()}. It updates itself when the site starts.`);
    return;
  }
  if (!/@[^/]*\.neon\./.test(url)) {
    throw new Error("DATABASE_URL is not a Neon address. This site needs a Neon database (neon.com); other Postgres hosts do not work.");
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
  // 3 tells start-container.sh to show the setup notice.
  process.exit(error instanceof NoDiskError ? 3 : 1);
});
