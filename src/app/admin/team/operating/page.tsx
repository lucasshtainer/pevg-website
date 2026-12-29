import { OperatingForm } from "@/components/admin/forms";
import { Shell } from "@/components/admin/shell";
import { requireAdminPage } from "@/server/auth";
import { getContent, getSectionVersion, getTeamParts } from "@/server/data";

export default async function Page() {
  await requireAdminPage();
  const { operating } = await getContent();
  return (
    <Shell title="Operating body" page="board" part="operating">
      <OperatingForm initial={operating} version={await getSectionVersion("operating")} hidden={!(await getTeamParts()).operating} />
    </Shell>
  );
}
