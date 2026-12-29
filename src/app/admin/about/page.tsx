import { AboutForm } from "@/components/admin/forms";
import { Shell } from "@/components/admin/shell";
import { requireAdminPage } from "@/server/auth";
import { getContent, getSectionVersion } from "@/server/data";

export default async function Page() {
  await requireAdminPage();
  return (
    <Shell title="About" page="about">
      <AboutForm initial={(await getContent()).about} version={await getSectionVersion("about")} />
    </Shell>
  );
}
