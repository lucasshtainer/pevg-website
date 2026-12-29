import Link from "next/link";
import { notFound } from "next/navigation";
import { TabForm } from "@/components/admin/forms";
import { Shell } from "@/components/admin/shell";
import { builtInTabs } from "@/lib/tabs";
import { requireAdminPage } from "@/server/auth";
import { getTabs } from "@/server/data";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  await requireAdminPage();
  const { id } = await params;
  const row = id === "new" ? null : (await getTabs()).find((t) => t.id === id);
  if (row === undefined) notFound();
  const content = builtInTabs.find((b) => b.kind === row?.kind)?.edit;
  return (
    <Shell title={!row ? "Add a page" : content ? `${row.label}: name and look` : row.label} page={row?.id} look>
      {content && (
        <p className="mb-8 max-w-2xl text-muted">
          The name in the menu, and the color and drawing at the top of the page. <Link href={content} className="font-medium text-mid underline underline-offset-4">Edit what is on it</Link>
        </p>
      )}
      <TabForm
        custom={!row || row.kind === "page"}
        version={row?.updatedAt.toISOString()}
        initial={{
          id: row?.id,
          label: row?.label ?? "",
          heading: row?.heading ?? "",
          tone: row?.tone ?? "blue",
          art: row?.art ?? "rooftops",
          imageUrl: row?.imageUrl ?? "",
          visible: row?.visible ?? true,
          blocks: row?.blocks ?? [{ id: "first", title: "", text: "", imageUrl: "", people: [] }],
        }}
      />
    </Shell>
  );
}
