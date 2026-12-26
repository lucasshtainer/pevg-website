import { route } from "@/server/api";
import { logOut } from "@/server/auth";

export const POST = route(async () => {
  await logOut();
});
