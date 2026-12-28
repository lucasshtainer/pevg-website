import { BoardGrid } from "@/components/public/board-grid";
import { Founders } from "@/components/public/founders";
import { PageTop } from "@/components/public/ui";
import { Words } from "@/components/public/words";
import { teams } from "@/lib/tabs";
import { getContent, getVisibleTeam, requireTab, tabMetadata } from "@/server/data";

export const generateMetadata = () => tabMetadata("board", "The board and analysts of the Private Equity & Venture Group.");

const heading = "title-lg mb-10 sm:mb-14";

export default async function Team() {
  const tab = await requireTab("board");
  const [board, analysts, { founders }] = await Promise.all([getVisibleTeam("board"), getVisibleTeam("analysts"), getContent()]);
  const names = founders.visible ? founders.people.filter((p) => p.visible) : [];
  return (
    <>
      <PageTop tab={tab} />
      <section className="wrap py-14 sm:py-20" aria-labelledby="board">
        <div className={names.length ? "grid gap-x-14 gap-y-16 lg:grid-cols-[minmax(0,1fr)_16rem] xl:gap-x-20 xl:grid-cols-[minmax(0,1fr)_18rem]" : ""}>
          <div>
            <h2 id="board" className={heading} data-reveal><Words text={teams.board} /></h2>
            {board.length ? <BoardGrid members={board} details /> : <p>The board will be listed here soon.</p>}
          </div>
          {names.length > 0 && <Founders title={founders.title} people={names} />}
        </div>
      </section>
      <section className="wrap pb-16 sm:pb-24" aria-labelledby="analysts">
        <h2 id="analysts" className={`${heading} border-t border-navy pt-14 sm:pt-20`} data-reveal><Words text={teams.analysts} /></h2>
        {analysts.length ? <BoardGrid members={analysts} details small /> : <p>Analysts will be listed here soon.</p>}
      </section>
    </>
  );
}
