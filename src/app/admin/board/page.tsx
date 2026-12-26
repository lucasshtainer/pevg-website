import { PeopleList } from "@/components/admin/people-list";
import { AddLink, Done, Shell } from "@/components/admin/shell";
import { requireAdminPage } from "@/server/auth";
import { getBoard } from "@/server/data";

export default async function Page({ searchParams }: { searchParams: Promise<{ done?: string }> }) {
  await requireAdminPage();
  const [rows, { done }] = await Promise.all([getBoard(), searchParams]);
  return (
    <Shell title="Board" action={<AddLink href="/admin/board/new">Add board member</AddLink>}>
      <Done what={done} />
      {rows.length ? (
        <PeopleList
          collection="board"
          rows={rows.map((m) => ({ id: m.id, name: m.name, detail: m.position, photoUrl: m.photoUrl, tags: m.visible ? [] : ["Hidden"] }))}
        />
      ) : (
        <p className="text-muted">No board members yet. Add the first one and it will appear on the Board page.</p>
      )}
    </Shell>
  );
}
