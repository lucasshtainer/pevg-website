import { PeopleList } from "@/components/admin/people-list";
import { AddLink, Done, Shell } from "@/components/admin/shell";
import { requireAdminPage } from "@/server/auth";
import { getSpeakers } from "@/server/data";

export default async function Page({ searchParams }: { searchParams: Promise<{ done?: string }> }) {
  await requireAdminPage();
  const [rows, { done }] = await Promise.all([getSpeakers(), searchParams]);
  return (
    <Shell title="Speakers" page="speakers" action={<AddLink href="/admin/speakers/new">Add speaker</AddLink>}>
      <Done what={done} />
      {rows.length ? (
        <PeopleList
          collection="speakers"
          rows={rows.map((s) => ({
            id: s.id,
            name: s.name,
            detail: [s.title, s.firm].filter(Boolean).join(", "),
            photoUrl: s.photoUrl,
            visible: s.visible,
            tags: [...(s.visible ? [] : ["Hidden on the site"]), ...(s.featured ? ["On the home page"] : [])],
          }))}
        />
      ) : (
        <p className="text-muted">No speakers yet. Add one, then link them to an event.</p>
      )}
    </Shell>
  );
}
