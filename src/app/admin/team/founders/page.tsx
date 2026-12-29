import { FoundersForm } from "@/components/admin/forms";
import { Shell } from "@/components/admin/shell";
import { requireAdminPage } from "@/server/auth";
import { getContent, getSectionVersion, getTeamParts } from "@/server/data";

export default async function Page() {
  await requireAdminPage();
  const { founders } = await getContent();
  return (
    <Shell title="Founding members" page="board" part="founders">
      <FoundersForm initial={founders} version={await getSectionVersion("founders")} hidden={!(await getTeamParts()).founders} />
    </Shell>
  );
}
