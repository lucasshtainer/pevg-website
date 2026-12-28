import { PeopleList } from "@/components/admin/people-list";
import { AddLink, Done, Shell } from "@/components/admin/shell";
import { builtInTabs } from "@/lib/tabs";
import { requireAdminPage } from "@/server/auth";
import { getTabs } from "@/server/data";

export default async function Page({ searchParams }: { searchParams: Promise<{ done?: string }> }) {
  await requireAdminPage();
  const [rows, { done }] = await Promise.all([getTabs(), searchParams]);
  return (
    <Shell title="Tabs and pages" action={<AddLink href="/admin/tabs/new">Add tab</AddLink>}>
      <Done what={done} />
      <p className="mb-6 max-w-2xl text-muted">
        These are the tabs in the menu. Hide one to take it off the site and keep everything in it. Pages that came with the site can be hidden but not deleted. Recruiting is always the button at the end of the menu.
      </p>
      <PeopleList
        collection="tabs"
        rows={rows.map((t) => ({
          id: t.id,
          name: t.label,
          detail: `/${t.slug}`,
          photoUrl: "",
          visible: t.visible,
          tags: t.visible ? [] : ["Hidden on the site"],
          fixed: t.kind !== "page",
          contentHref: builtInTabs.find((b) => b.kind === t.kind)?.edit,
        }))}
      />
    </Shell>
  );
}
