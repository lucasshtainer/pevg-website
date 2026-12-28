import { PeopleList } from "@/components/admin/people-list";
import { AddLink, Done, Shell } from "@/components/admin/shell";
import { type TeamKey, teams } from "@/lib/tabs";
import { requireAdminPage } from "@/server/auth";
import { getBoard } from "@/server/data";

const add: Record<TeamKey, string> = { board: "Add board member", analysts: "Add analyst" };

export default async function Page({ searchParams }: { searchParams: Promise<{ done?: string }> }) {
  await requireAdminPage();
  const [people, { done }] = await Promise.all([getBoard(), searchParams]);
  return (
    <Shell title="Team">
      <Done what={done} />
      {(Object.keys(teams) as TeamKey[]).map((team) => {
        const rows = people.filter((m) => m.team === team);
        return (
          <section key={team} className="mb-14">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
              <h2 className="text-xl font-medium text-navy">{teams[team]}</h2>
              <AddLink href={`/admin/team/new?team=${team}`}>{add[team]}</AddLink>
            </div>
            {rows.length ? (
              <PeopleList
                collection="board"
                rows={rows.map((m) => ({
                  id: m.id,
                  name: m.name,
                  detail: m.position || [m.school, m.classYear].filter(Boolean).join(" "),
                  photoUrl: m.photoUrl,
                  visible: m.visible,
                  tags: m.visible ? [] : ["Hidden on the site"],
                }))}
              />
            ) : (
              <p className="text-muted">Nobody here yet. People you add appear under {teams[team]} on the Team page.</p>
            )}
          </section>
        );
      })}
    </Shell>
  );
}
