"use client";
/* eslint-disable @next/next/no-img-element -- tiny admin thumbnails */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { ApiError, api } from "./client";
import { DeleteButton } from "./confirm";
import { buttons } from "./fields";
import { SortableList } from "./sortable";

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

/** Hides something on the site with one click, or shows it again. */
function HideButton({ collection, row, onDone }: { collection: string; row: Row; onDone: (text: string, bad?: boolean) => void }) {
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      disabled={busy}
      className={`${buttons.plain} min-w-20`}
      aria-label={`${row.visible ? "Hide" : "Show"} ${row.name} on the site`}
      onClick={async () => {
        setBusy(true);
        try {
          await api(collection, "PATCH", { id: row.id, visible: !row.visible });
          onDone(row.visible ? `${row.name} is now hidden on the site. Nothing was deleted.` : `${row.name} is on the site again.`);
        } catch (e) {
          onDone(e instanceof ApiError ? e.message : "This could not be changed. Try again.", true);
        } finally {
          setBusy(false);
        }
      }}
    >
      {row.visible ? "Hide" : "Show"}
    </button>
  );
}

export function PeopleList({ collection, rows }: { collection: "board" | "speakers" | "tabs"; rows: Row[] }) {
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
        await api(`${collection}/order`, "PUT", { ids: next.map((r) => r.id) });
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
        {note?.text ?? "Drag to reorder, or use the arrows. The site uses this order."}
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
              <HideButton collection={collection} row={row} onDone={(text, bad) => { setNote({ text, bad }); router.refresh(); }} />
              {row.contentHref && <Link href={row.contentHref} className={buttons.plain} aria-label={`Edit the content of ${row.name}`}>Content</Link>}
              <Link href={`/admin/${collection === "board" ? "team" : collection}/${row.id}`} className={buttons.plain} aria-label={row.contentHref ? `Edit the name and style of ${row.name}` : `Edit ${row.name}`}>
                {row.contentHref ? "Style" : "Edit"}
              </Link>
              {!row.fixed && <DeleteButton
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
