import { notFound } from "next/navigation";
import { PersonForm } from "@/components/admin/forms";
import { Shell } from "@/components/admin/shell";
import { requireAdminPage } from "@/server/auth";
import { getBoard } from "@/server/data";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  await requireAdminPage();
  const { id } = await params;
  const row = id === "new" ? null : (await getBoard()).find((m) => m.id === id);
  if (row === undefined) notFound();
  return (
    <Shell title={row ? row.name : "Add board member"} back={["/admin/board", "All board members"]}>
      <PersonForm
        kind="board"
        version={row?.updatedAt.toISOString()}
        initial={{
          id: row?.id,
          name: row?.name ?? "",
          position: row?.position ?? "",
          school: row?.school ?? "",
          classYear: row?.classYear ?? "",
          bio: row?.bio ?? "",
          linkedin: row?.linkedin ?? "",
          photoUrl: row?.photoUrl ?? "",
          visible: row?.visible ?? true,
        }}
      />
    </Shell>
  );
}
