import { PeopleList } from "@/components/admin/people-list";
import { AddLink, Done, Shell } from "@/components/admin/shell";
import { builtInTabs } from "@/lib/tabs";
import { requireAdminPage } from "@/server/auth";
import { getTabs, type Tab } from "@/server/data";

const toRow = (t: Tab) => ({
  id: t.id,
  name: t.label,
  detail: `/${t.slug}`,
  photoUrl: "",
  visible: t.visible,
  tags: t.visible ? [] : ["Hidden on the site"],
  fixed: t.kind !== "page",
  contentHref: builtInTabs.find((b) => b.kind === t.kind)?.edit,
});

export default async function Page({ searchParams }: { searchParams: Promise<{ done?: string }> }) {
  await requireAdminPage();
  const [rows, { done }] = await Promise.all([getTabs(), searchParams]);
  const button = rows.filter((t) => t.kind === "recruiting");
  const list = rows.filter((t) => t.kind !== "recruiting");
  return (
    <Shell title="Menu order" action={<AddLink href="/admin/tabs/new">Add a page</AddLink>}>
      <Done what={done} />
      <p className="mb-6 max-w-2xl text-muted">
        These are the pages in the site menu. Hide one to take it off the site and keep everything in it. Pages that came with the site can be hidden but not deleted.
      </p>
      <PeopleList collection="tabs" rows={list.map(toRow)} last={button.map((t) => t.id)} />
      {button.length > 0 && (
        <section className="mt-10">
          <h2 className="text-xl font-medium text-navy">Button at the end of the menu</h2>
          <PeopleList collection="tabs" rows={button.map(toRow)} last={[]} />
        </section>
      )}
    </Shell>
  );
}
