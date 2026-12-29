import { BoardGrid } from "@/components/public/board-grid";
import { NameSection } from "@/components/public/names";
import { PageTop } from "@/components/public/ui";
import { Words } from "@/components/public/words";
import { teams } from "@/lib/tabs";
import { getContent, getTeamParts, getVisibleTeam, requireTab, tabMetadata } from "@/server/data";

export const generateMetadata = () => tabMetadata("board", "The board and analysts of the Private Equity & Venture Group.");

const heading = "title-lg mb-10 sm:mb-14";

export default async function Team() {
  const tab = await requireTab("board");
  const [board, analysts, { founders, operating }, shown] = await Promise.all([getVisibleTeam("board"), getVisibleTeam("analysts"), getContent(), getTeamParts()]);
  // Each part has its own switch, so either one can show without the other.
  const lists = [
    { key: "founders", show: shown.founders, title: founders.title, people: founders.people.filter((p) => p.visible).map((p) => ({ ...p, detail: [p.school, p.classYear].filter(Boolean).join(" ") })) },
    { key: "operating", show: shown.operating, title: operating.title, people: operating.people.map((p) => ({ ...p, detail: "" })) },
  ].filter((l) => l.show && l.people.length > 0);
  return (
    <>
      <PageTop tab={tab} />
      {(shown.board || lists.length > 0) && <section className="wrap py-14 sm:py-20" aria-label={shown.board ? teams.board : "People"}>
        <div className={shown.board && lists.length ? "grid gap-x-14 gap-y-16 lg:grid-cols-[minmax(0,1fr)_16rem] xl:gap-x-20 xl:grid-cols-[minmax(0,1fr)_18rem]" : ""}>
          {shown.board && <div>
            <h2 id="board" className={heading} data-reveal><Words text={teams.board} /></h2>
            {board.length ? <BoardGrid members={board} details /> : <p>The board will be listed here soon.</p>}
          </div>}
          {/* Beside the board on wide screens, under it on small ones. */}
          {lists.length > 0 && (
            <aside aria-label="More people" className={`min-w-0 space-y-14 ${shown.board ? "lg:sticky lg:top-28 lg:self-start" : "max-w-[42rem]"}`}>
              {lists.map((l) => <NameSection key={l.key} title={l.title} people={l.people} />)}
            </aside>
          )}
        </div>
      </section>}
      {shown.analysts && <section className="wrap pb-16 sm:pb-24" aria-labelledby="analysts">
        <h2 id="analysts" className={`${heading} pt-14 sm:pt-20 ${shown.board || lists.length ? "border-t border-navy" : ""}`} data-reveal><Words text={teams.analysts} /></h2>
        {analysts.length ? <BoardGrid members={analysts} details small /> : <p>Analysts will be listed here soon.</p>}
      </section>}
      {!shown.board && !shown.analysts && !lists.length && <p className="wrap py-14 sm:py-20">The team will be listed here soon.</p>}
    </>
  );
}
