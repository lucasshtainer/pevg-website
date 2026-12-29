import { notFound } from "next/navigation";
import { EventForm } from "@/components/admin/forms";
import { Shell } from "@/components/admin/shell";
import { toNewYork } from "@/lib/time";
import { requireAdminPage } from "@/server/auth";
import { getEvents, getSpeakers } from "@/server/data";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  await requireAdminPage();
  const { id } = await params;
  const [events, speakers] = await Promise.all([getEvents(), getSpeakers()]);
  const row = id === "new" ? null : events.find((e) => e.id === id);
  if (row === undefined) notFound();
  return (
    <Shell title={row ? row.title : "Add event"} page="events" back={["/admin/events", "All events"]}>
      <EventForm
        version={row?.updatedAt.toISOString()}
        people={speakers.map((s) => ({ id: s.id, name: s.name, detail: [s.title, s.firm].filter(Boolean).join(", ") }))}
        initial={{
          id: row?.id,
          title: row?.title ?? "",
          startsAt: row ? toNewYork(row.startsAt) : "",
          endsAt: row?.endsAt ? toNewYork(row.endsAt) : "",
          location: row?.location ?? "",
          description: row?.description ?? "",
          imageUrl: row?.imageUrl ?? "",
          rsvpUrl: row?.rsvpUrl ?? "",
          published: row?.published ?? false,
          speakerIds: row?.speakers.map((s) => s.id) ?? [],
        }}
      />
    </Shell>
  );
}
