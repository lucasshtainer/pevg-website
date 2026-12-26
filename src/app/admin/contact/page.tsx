import { ContactForm } from "@/components/admin/forms";
import { Shell } from "@/components/admin/shell";
import { requireAdminPage } from "@/server/auth";
import { getContent } from "@/server/data";

export default async function Page() {
  await requireAdminPage();
  return (
    <Shell title="Contact and footer">
      <ContactForm initial={(await getContent()).contact} />
    </Shell>
  );
}
