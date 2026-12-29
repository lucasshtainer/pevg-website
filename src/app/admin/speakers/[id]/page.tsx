import { notFound } from "next/navigation";
import { PersonForm } from "@/components/admin/forms";
import { Shell } from "@/components/admin/shell";
import { requireAdminPage } from "@/server/auth";
import { getSpeakers } from "@/server/data";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  await requireAdminPage();
  const { id } = await params;
  const row = id === "new" ? null : (await getSpeakers()).find((s) => s.id === id);
  if (row === undefined) notFound();
  return (
    <Shell title={row ? row.name : "Add speaker"} page="speakers" back={["/admin/speakers", "All speakers"]}>
      <PersonForm
        kind="speakers"
        version={row?.updatedAt.toISOString()}
        initial={{
          id: row?.id,
          name: row?.name ?? "",
          title: row?.title ?? "",
          firm: row?.firm ?? "",
          bio: row?.bio ?? "",
          linkedin: row?.linkedin ?? "",
          photoUrl: row?.photoUrl ?? "",
          featured: row?.featured ?? false,
          visible: row?.visible ?? true,
        }}
      />
    </Shell>
  );
}
