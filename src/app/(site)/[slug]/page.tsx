import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { BoardGrid } from "@/components/public/board-grid";
import { NameList } from "@/components/public/founders";
import { PageTop, Prose, Split } from "@/components/public/ui";
import type { Block } from "@/lib/content";
import { getVisibleTabs } from "@/server/data";

// Pages made in the admin panel. The built-in ones have their own files, which win over this one.

type Props = { params: Promise<{ slug: string }> };
const find = async ({ params }: Props) => {
  const { slug } = await params;
  return (await getVisibleTabs()).find((t) => t.kind === "page" && t.slug === slug);
};

export async function generateMetadata(props: Props): Promise<Metadata> {
  const tab = await find(props);
  if (!tab) return { title: "Page not found" };
  const text = tab.blocks.map((b) => b.text).join(" ").replace(/\s+/g, " ").trim().slice(0, 160);
  return { title: tab.heading || tab.label, ...(text ? { description: text } : {}), alternates: { canonical: `/${tab.slug}` } };
}

function People({ people }: { people: Block["people"] }) {
  if (!people.some((p) => p.photoUrl)) {
    return <NameList people={people} className="max-w-[42rem] border-t border-line" />;
  }
  return <BoardGrid members={people.map((p) => ({ ...p, position: p.detail, school: "", classYear: "", bio: "" }))} />;
}

function Body({ block }: { block: Block }) {
  return (
    <div className="space-y-10">
      {block.imageUrl && (
        <div className="relative aspect-video overflow-hidden bg-columbia">
          <Image src={block.imageUrl} alt="" fill sizes="(min-width: 1024px) 60vw, 95vw" className="object-cover" />
        </div>
      )}
      {block.text && <Prose text={block.text} />}
      {block.people.length > 0 && <People people={block.people} />}
    </div>
  );
}

export default async function CustomPage(props: Props) {
  const tab = await find(props);
  if (!tab) notFound();
  const blocks = tab.blocks.filter((b) => b.title || b.text || b.imageUrl || b.people.length);
  return (
    <>
      <PageTop tab={tab} />
      {!blocks.length && <p className="wrap py-14 sm:py-20">This page is being written. Please check back soon.</p>}
      {blocks.map((b, i) =>
        b.title ? (
          <Split key={b.id} title={b.title} first={i === 0}><Body block={b} /></Split>
        ) : (
          <section key={b.id} className="wrap py-14 sm:py-20"><Body block={b} /></section>
        ),
      )}
    </>
  );
}
