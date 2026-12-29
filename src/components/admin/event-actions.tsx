"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { DeleteButton } from "./confirm";
import { buttons } from "./styles";
import { ToggleButton } from "./toggle";

export function EventActions({ id, title, published }: { id: string; title: string; published: boolean }) {
  const router = useRouter();
  return (
    <div className="flex flex-wrap items-center gap-2">
      <ToggleButton collection="events" id={id} name={title} visible={published} />
      <Link href={`/admin/events/${id}`} className={buttons.plain} aria-label={`Edit ${title}`}>Edit</Link>
      <DeleteButton quiet path={`events?id=${id}`} name={title} onDeleted={() => router.refresh()} />
    </div>
  );
}
