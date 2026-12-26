import { z } from "zod";
import { readJson, route, UserError } from "@/server/api";
import { logIn } from "@/server/auth";

const body = z.object({ password: z.string().max(200) });

export const POST = route(async (request) => {
  const parsed = body.safeParse(await readJson(request));
  if (!parsed.success) throw new UserError("Enter the password.");
  switch (await logIn(request, parsed.data.password)) {
    case "wrong":
      throw new UserError("That password is not right.", 401);
    case "limited":
      throw new UserError("Too many wrong passwords. Wait 15 minutes, then try again.", 429);
    case "unconfigured":
      throw new UserError("The admin panel is not set up yet. Set ADMIN_PASSWORD and SESSION_SECRET, then restart the site.", 503);
  }
});
