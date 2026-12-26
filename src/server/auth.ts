import "server-only";
import { and, count, eq, gt, lt } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getDb } from "@/db";
import { loginAttempts } from "@/db/schema";
import { createToken, fingerprint, passwordMatches, type Secrets, SESSION_DAYS, verifyToken } from "./token";

const COOKIE = "pevg_admin";
const WINDOW_MINUTES = 15;
const MAX_PER_VISITOR = 5;
// High enough that a few strangers cannot lock the board out for long.
const MAX_TOTAL = 300;

/** Null unless both values are really set, so an unconfigured site stays locked. */
export function getSecrets(): Secrets | null {
  const password = process.env.ADMIN_PASSWORD ?? "";
  const secret = process.env.SESSION_SECRET ?? "";
  if (!password || secret.length < 32 || password.startsWith("replace-with") || secret.startsWith("replace-with")) return null;
  return { password, secret };
}

export async function isAdmin(): Promise<boolean> {
  const secrets = getSecrets();
  return !!secrets && verifyToken(secrets, (await cookies()).get(COOKIE)?.value);
}

/** Call at the top of every admin page except /admin itself. */
export async function requireAdminPage() {
  if (!(await isAdmin())) redirect("/admin");
}

function visitor(request: Request): string {
  // Render's traffic comes through Cloudflare, which always sets this header itself.
  // X-Forwarded-For is not used there, because a visitor can put made-up addresses in it.
  if (process.env.RENDER) return request.headers.get("cf-connecting-ip") ?? "unknown";
  // Vercel sets these headers itself. Anywhere else a visitor could fake them.
  if (!process.env.VERCEL) return "local";
  return request.headers.get("x-real-ip") ?? request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
}

export type LoginResult = "ok" | "wrong" | "limited" | "unconfigured";

export async function logIn(request: Request, password: string): Promise<LoginResult> {
  const secrets = getSecrets();
  if (!secrets) return "unconfigured";

  const db = await getDb();
  const who = fingerprint(secrets, visitor(request));
  const since = new Date(Date.now() - WINDOW_MINUTES * 60_000);

  // The attempt is recorded before the check, so parallel guesses all count.
  const [attempt] = await db.insert(loginAttempts).values({ who }).returning({ id: loginAttempts.id });
  const [[mine], [all]] = await Promise.all([
    db.select({ n: count() }).from(loginAttempts).where(and(eq(loginAttempts.who, who), gt(loginAttempts.createdAt, since))),
    db.select({ n: count() }).from(loginAttempts).where(gt(loginAttempts.createdAt, since)),
  ]);
  if ((mine?.n ?? 0) > MAX_PER_VISITOR || (all?.n ?? 0) > MAX_TOTAL) {
    // A blocked try is not counted, so waiting out the window always works.
    await db.delete(loginAttempts).where(eq(loginAttempts.id, attempt!.id));
    return "limited";
  }
  if (!passwordMatches(secrets, password)) return "wrong";

  await Promise.all([
    db.delete(loginAttempts).where(eq(loginAttempts.who, who)),
    db.delete(loginAttempts).where(lt(loginAttempts.createdAt, since)),
  ]);
  (await cookies()).set(COOKIE, createToken(secrets), {
    httpOnly: true,
    sameSite: "lax",
    // `next start` on localhost has no HTTPS, and Safari drops Secure cookies there.
    secure: process.env.NODE_ENV === "production" && !/^(localhost|127\.0\.0\.1)(:|$)/.test(request.headers.get("host") ?? ""),
    path: "/",
    maxAge: SESSION_DAYS * 86_400,
  });
  return "ok";
}

export async function logOut() {
  (await cookies()).delete(COOKIE);
}
