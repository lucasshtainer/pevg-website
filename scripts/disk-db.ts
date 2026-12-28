// Gets the database on an attached disk ready before the site starts.
// Creating a database takes over 800 MB of memory, which small servers do not have, so the
// Docker build makes an empty one (`disk-db.ts template`) and the first start copies it.
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { dataDir } from "../src/lib/data-dir";
import { openPGlite } from "../src/db/pglite";

const template = path.join(process.cwd(), "db-template");
const [mode, target] = process.argv.slice(2);

async function open(dir: string, query: string) {
  const db = openPGlite(dir);
  await db.query(query);
  await db.close();
}

const KEEP = 3;

/**
 * Copies the database before a new version of the site changes its tables. Nothing else has it open
 * at this point. If the copy cannot be made, the start stops here and the content is left as it was.
 */
function backUp() {
  const root = dataDir();
  const db = path.join(root, "db");
  const mark = path.join(root, ".db-version");
  const journal = JSON.parse(readFileSync(path.join(process.cwd(), "drizzle/meta/_journal.json"), "utf8")) as { entries: { tag: string }[] };
  const latest = journal.entries.at(-1)!.tag;
  if (process.env.DATABASE_URL || (existsSync(mark) && readFileSync(mark, "utf8") === latest)) return;
  if (existsSync(db)) {
    const name = `db-backup-${Date.now()}`;
    const part = path.join(root, `part-${name}`);
    cpSync(db, part, { recursive: true });
    renameSync(part, path.join(root, name));
    console.log(`Saved a copy of the database as ${name} before updating it.`);
    const old = readdirSync(root).filter((f) => /^db-backup-\d+$/.test(f)).sort().slice(0, -KEEP);
    for (const f of old) rmSync(path.join(root, f), { recursive: true });
  }
  mkdirSync(root, { recursive: true });
  writeFileSync(mark, latest);
}

function prepare() {
  const root = dataDir();
  const db = path.join(root, "db");
  const checked = path.join(root, ".db-checked");
  if (process.env.DATABASE_URL || !existsSync(template) || (existsSync(db) && existsSync(checked))) return;

  if (existsSync(db)) {
    // An older version could be stopped halfway through creating this. Try it in a separate process.
    const complete = ["PG_VERSION", "postgresql.conf", "global/pg_control"].every((file) => existsSync(path.join(db, file)));
    const probe = complete && spawnSync(process.execPath, ["--import", "tsx", process.argv[1]!, "probe", db], { timeout: 60_000, stdio: "ignore" });
    if (probe && probe.signal) throw new Error("The database on the disk could not be checked in time. Nothing was changed. Redeploy to try again.");
    if (!probe || probe.status !== 0) {
      const aside = path.join(root, `db-unfinished-${Date.now()}`);
      renameSync(db, aside);
      console.log(`The database on the disk was not finished. It was kept as ${aside}, and a new one takes its place.`);
    }
  }
  if (!existsSync(db)) {
    // Copied under another name first, so an interrupted copy is never mistaken for a database.
    const copy = path.join(root, `db-copy-${Date.now()}`);
    mkdirSync(root, { recursive: true });
    cpSync(template, copy, { recursive: true });
    renameSync(copy, db);
    console.log("Created the database on the disk.");
  }
  writeFileSync(checked, "");
}

async function main() {
  if (mode === "template") await open(template, "select 1");
  else if (mode === "probe") {
    // The site adds these records right after creating its tables. Without them there is no content to lose.
    await open(target!, "select 1 / count(*) from seed_marks");
  } else {
    prepare();
    backUp();
  }
}

main().then(
  () => process.exit(0),
  (error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  },
);
