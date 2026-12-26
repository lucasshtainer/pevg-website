// Creates .env.local on first run so `npm install && npm run dev` just works.
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";

if (!existsSync(".env.local")) {
  const password = randomBytes(6).toString("hex");
  const text = readFileSync(".env.example", "utf8")
    .replace(/^ADMIN_PASSWORD=.*$/m, `ADMIN_PASSWORD=${password}`)
    .replace(/^SESSION_SECRET=.*$/m, `SESSION_SECRET=${randomBytes(32).toString("hex")}`);
  writeFileSync(".env.local", text, { mode: 0o600 });
  console.log("\nCreated .env.local. Your admin password is the ADMIN_PASSWORD line in that file.\n");
}
