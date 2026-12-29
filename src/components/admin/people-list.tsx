"use client";
/* eslint-disable @next/next/no-img-element -- tiny admin thumbnails */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { ApiError, api } from "./client";
import { DeleteButton } from "./confirm";
import { buttons } from "./styles";
import { SortableList } from "./sortable";
import { ToggleButton } from "./toggle";

type Row = {
  id: string;
  name: string;
  detail: string;
  photoUrl: string;
  tags: string[];
  visible: boolean;
  /** Tabs only: where the words on this page are edited, and whether it can be deleted. */
  contentHref?: string;
  fixed?: boolean;
};

/** "last" are ids that always stay at the end and cannot be moved. */
export function PeopleList({ collection, rows, last = [] }: { collection: "board" | "speakers" | "tabs"; rows: Row[]; last?: string[] }) {
  const router = useRouter();
  const [draft, setDraft] = useState<Row[] | null>(null);
  const [note, setNote] = useState<{ text: string; bad?: boolean } | null>(null);

  // One request at a time, always ending with the newest order. Otherwise a slow
  // early request could arrive last and undo later moves.
  const waiting = useRef<Row[] | null>(null);
  const sending = useRef(false);

  async function saveOrder(latest: Row[]) {
    waiting.current = latest;
    if (sending.current) return;
    sending.current = true;
    setNote({ text: "Saving order" });
    try {
      while (waiting.current) {
        const next: Row[] = waiting.current;
        waiting.current = null;
        await api(`${collection}/order`, "PUT", { ids: [...next.map((r) => r.id), ...last] });
      }
      setNote({ text: "Order saved." });
    } catch (e) {
      waiting.current = null;
      setDraft(null);
      setNote({ text: `The order was not saved. ${e instanceof ApiError ? e.message : "Try again."}`, bad: true });
    } finally {
      sending.current = false;
    }
    router.refresh();
  }

  // Follow the new order while dragging, but always show the latest saved details.
  const byId = new Map(rows.map((r) => [r.id, r]));
  const shown =
    draft && draft.length === rows.length && draft.every((r) => byId.has(r.id)) ? draft.map((r) => byId.get(r.id)!) : rows;

  return (
    <>
      <p role="status" className={`mb-3 min-h-6 text-sm font-medium ${note?.bad ? "text-danger" : "text-muted"}`}>
        {note?.text ?? (rows.length > 1 ? "Drag to reorder, or use the arrows. The site uses this order." : "")}
      </p>
      <SortableList items={shown} label={(r) => r.name} onChange={setDraft} onCommit={saveOrder}>
        {(row) => (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
            <div className="flex min-w-0 flex-1 basis-52 items-center gap-3">
              {collection === "tabs" ? null : row.photoUrl ? (
                <img src={row.photoUrl} alt="" className={`h-14 w-11 shrink-0 bg-columbia object-cover ${row.visible ? "" : "opacity-40"}`} />
              ) : (
                <span className="h-14 w-11 shrink-0 bg-columbia" />
              )}
              <div className="min-w-0">
                <p className="font-medium break-words text-navy">{row.name}</p>
                <p className="text-sm break-words text-muted">{row.detail}</p>
                {row.tags.length > 0 && <p className="text-sm font-medium text-mid">{row.tags.join(", ")}</p>}
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <ToggleButton collection={collection} id={row.id} name={row.name} visible={row.visible} onDone={(text, bad) => setNote({ text, bad })} />
              {row.contentHref && <Link href={row.contentHref} className={buttons.plain} aria-label={`Edit the content of ${row.name}`}>Edit</Link>}
              <Link href={`/admin/${collection === "board" ? "team" : collection}/${row.id}`} className={buttons.plain} aria-label={row.contentHref ? `Edit the name and style of ${row.name}` : `Edit ${row.name}`}>
                {row.contentHref ? "Name and look" : "Edit"}
              </Link>
              {!row.fixed && <DeleteButton
                quiet
                path={`${collection}?id=${row.id}`}
                name={row.name}
                onDeleted={() => {
                  setNote({ text: `${row.name} was deleted.` });
                  router.refresh();
                }}
              />}
            </div>
          </div>
        )}
      </SortableList>
    </>
  );
}
