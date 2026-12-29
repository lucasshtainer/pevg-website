import { RecruitingForm } from "@/components/admin/forms";
import { Shell } from "@/components/admin/shell";
import { requireAdminPage } from "@/server/auth";
import { getContent, getSectionVersion } from "@/server/data";

export default async function Page() {
  await requireAdminPage();
  return (
    <Shell title="Recruiting" page="recruiting">
      <RecruitingForm initial={(await getContent()).recruiting} version={await getSectionVersion("recruiting")} />
    </Shell>
  );
}
