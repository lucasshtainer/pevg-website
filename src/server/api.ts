import "server-only";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { isAdmin } from "./auth";

/** An error whose message is safe and useful to show to the person using the admin panel. */
export class UserError extends Error {
  constructor(
    message: string,
    readonly status = 400,
    readonly fields?: Record<string, string>,
  ) {
    super(message);
  }
}

export const conflict = () =>
  new UserError("Someone else saved changes to this while you were editing, so yours were not saved. Copy anything you want to keep, then reload the page.", 409);

const fail = (message: string, status: number, fields?: Record<string, string>) =>
  Response.json({ error: message, fields }, { status, headers: { "Cache-Control": "no-store" } });

/** Rejects requests sent by other websites. SameSite cookies already cover this; it is a second lock. */
function sameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try {
    return new URL(origin).host === (request.headers.get("x-forwarded-host") ?? request.headers.get("host"));
  } catch {
    return false;
  }
}

type Handler<P> = (request: Request, params: P) => Promise<unknown>;

/** Shared error handling for API routes. Does not check the session. */
export function route<P = Record<string, never>>(handler: Handler<P>) {
  return async (request: Request, context: { params: Promise<P> }) => {
    try {
      if (!sameOrigin(request)) return fail("This request came from another website.", 403);
      const result = await handler(request, await context.params);
      return Response.json(result ?? { ok: true }, { headers: { "Cache-Control": "no-store" } });
    } catch (error) {
      if (error instanceof UserError) return fail(error.message, error.status, error.fields);
      if (error instanceof z.ZodError) {
        const fields: Record<string, string> = {};
        for (const issue of error.issues) fields[issue.path.join(".")] ??= issue.message;
        return fail("Nothing was saved. Fix the marked fields and save again.", 422, fields);
      }
      console.error(error);
      return fail("Something went wrong on our side, and nothing was saved. Try again in a moment.", 500);
    }
  };
}

/** Every admin mutation and upload goes through here: no valid session, no access. */
export function adminRoute<P = Record<string, never>>(handler: Handler<P>) {
  return route<P>(async (request, params) => {
    if (!(await isAdmin())) throw new UserError("You are logged out. Log in again to save your changes.", 401);
    const result = await handler(request, params);
    revalidatePath("/", "layout");
    return result;
  });
}

export async function readJson(request: Request): Promise<unknown> {
  if (!request.headers.get("content-type")?.startsWith("application/json")) throw new UserError("Expected JSON.", 415);
  try {
    // Postgres cannot store the NUL character, which some copied text contains.
    return JSON.parse(await request.text(), (_, value) => (typeof value === "string" ? value.replaceAll("\0", "") : value));
  } catch {
    throw new UserError("The request could not be read.");
  }
}
