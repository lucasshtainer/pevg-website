import { HomeForm } from "@/components/admin/forms";
import { Shell } from "@/components/admin/shell";
import { requireAdminPage } from "@/server/auth";
import { getContent, getSectionVersion } from "@/server/data";

export default async function Page() {
  await requireAdminPage();
  return (
    <Shell title="Home" page="home">
      <HomeForm initial={(await getContent()).home} version={await getSectionVersion("home")} />
    </Shell>
  );
}
