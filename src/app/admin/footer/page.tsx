import { FooterForm } from "@/components/admin/forms";
import { Shell } from "@/components/admin/shell";
import { requireAdminPage } from "@/server/auth";
import { getContent, getSectionVersion } from "@/server/data";

export default async function Page() {
  await requireAdminPage();
  return (
    <Shell title="Footer">
      <FooterForm initial={(await getContent()).contact} version={await getSectionVersion("contact")} />
    </Shell>
  );
}
