import { TeamList } from "@/components/admin/team-list";
import { requireAdminPage } from "@/server/auth";

export default async function Page({ searchParams }: { searchParams: Promise<{ done?: string }> }) {
  await requireAdminPage();
  return <TeamList team="analysts" done={(await searchParams).done} />;
}
