import { ContactForm } from "@/components/admin/forms";
import { Shell } from "@/components/admin/shell";
import { requireAdminPage } from "@/server/auth";
import { getContent, getSectionVersion } from "@/server/data";

export default async function Page() {
  await requireAdminPage();
  return (
    <Shell title="Contact details" page="contact">
      <ContactForm initial={(await getContent()).contact} version={await getSectionVersion("contact")} />
    </Shell>
  );
}
