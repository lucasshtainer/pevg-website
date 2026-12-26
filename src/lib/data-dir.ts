import { accessSync, constants, statSync } from "node:fs";
import path from "node:path";

/** Where the built-in database and photos are kept when no DATABASE_URL is set. */
export function dataDir(): string {
  return process.env.DATA_DIR || (process.env.RENDER ? "/var/data" : path.join(process.cwd(), ".data"));
}

export class NoDiskError extends Error {}

/** Hosts wipe their own files on every restart, so an online site only starts with a real disk attached. */
export function assertLastingStorage() {
  if (process.env.VERCEL) {
    throw new Error("DATABASE_URL is not set. Connect a Neon database to this Vercel project, then redeploy.");
  }
  if (!process.env.RENDER) return;
  const dir = dataDir();
  let mounted = false;
  try {
    // A mounted disk is a different device from the folder that holds it.
    mounted = statSync(dir).dev !== statSync(path.dirname(dir)).dev;
  } catch {}
  if (!mounted) {
    throw new NoDiskError(`No disk is attached at ${dir}. In Render, open this service, add a disk with the mount path ${dir}, then redeploy.`);
  }
  try {
    accessSync(dir, constants.R_OK | constants.W_OK);
  } catch {
    throw new Error(`The disk at ${dir} is attached, but the site is not allowed to write to it.`);
  }
}
