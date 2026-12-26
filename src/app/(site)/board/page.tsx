import type { Metadata } from "next";
import { BoardGrid } from "@/components/public/board-grid";
import { PageTop } from "@/components/public/ui";
import { getVisibleBoard } from "@/server/data";

export const metadata: Metadata = {
  title: "Board",
  description: "The students who run the Private Equity & Venture Group.",
  alternates: { canonical: "/board" },
};

export default async function Board() {
  const members = await getVisibleBoard();
  return (
    <>
      <PageTop title="Board" view="rooftops" />
      <section className="wrap py-14 sm:py-20" aria-label="Board members">
        {members.length ? <BoardGrid members={members} bios /> : <p>The board will be listed here soon.</p>}
      </section>
    </>
  );
}
