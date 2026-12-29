import { type TeamKey, teams } from "@/lib/tabs";
import { getBoard } from "@/server/data";
import { PeopleList } from "./people-list";
import { AddLink, Done, Shell } from "./shell";

const add: Record<TeamKey, string> = { board: "Add board member", analysts: "Add analyst" };

/** One group of people on the Team page. */
export async function TeamList({ team, done }: { team: TeamKey; done?: string }) {
  const rows = (await getBoard()).filter((m) => m.team === team);
  return (
    <Shell title={teams[team]} page="board" part={team} action={<AddLink href={`/admin/team/new?team=${team}`}>{add[team]}</AddLink>}>
      <Done what={done} />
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
    </Shell>
  );
}
