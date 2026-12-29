import { notFound } from "next/navigation";
import { PersonForm } from "@/components/admin/forms";
import { Shell } from "@/components/admin/shell";
import { teams } from "@/lib/tabs";
import { requireAdminPage } from "@/server/auth";
import { getBoard } from "@/server/data";

export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ team?: string }> }) {
  await requireAdminPage();
  const [{ id }, { team: asked }] = await Promise.all([params, searchParams]);
  const row = id === "new" ? null : (await getBoard()).find((m) => m.id === id);
  if (row === undefined) notFound();
  const team = (row?.team ?? asked) === "analysts" ? "analysts" : "board";
  return (
    <Shell title={row ? row.name : team === "analysts" ? "Add analyst" : "Add board member"} page="board" at={`/admin/team/${team}`} back={[`/admin/team/${team}`, teams[team]]}>
      <PersonForm
        key={row?.id ?? team}
        kind="board"
        version={row?.updatedAt.toISOString()}
        initial={{
          id: row?.id,
          name: row?.name ?? "",
          team,
          email: row?.email ?? "",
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
