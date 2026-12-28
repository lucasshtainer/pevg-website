import { FoundersForm } from "@/components/admin/forms";
import { Shell } from "@/components/admin/shell";
import { requireAdminPage } from "@/server/auth";
import { getContent, getSectionVersion } from "@/server/data";

export default async function Page() {
  await requireAdminPage();
  return (
    <Shell title="Founding members">
      <FoundersForm initial={(await getContent()).founders} version={await getSectionVersion("founders")} />
    </Shell>
  );
}
