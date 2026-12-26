"use client";
import { type ReactNode, useEffect, useRef, useState } from "react";

const move = <T,>(items: T[], from: number, to: number) => {
  const next = [...items];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
};

/** A list you can reorder by dragging the handle, or with the Up and Down buttons. */
export function SortableList<T extends { id: string }>({
  items,
  label,
  onChange,
  onCommit,
  children,
}: {
  items: T[];
  label: (item: T) => string;
  onChange: (items: T[]) => void;
  /** Called once when a move is finished. */
  onCommit?: (items: T[]) => void;
  children: (item: T, index: number) => ReactNode;
}) {
  const list = useRef<HTMLOListElement>(null);
  const latest = useRef(items);
  const [dragging, setDragging] = useState<string | null>(null);
  const [status, setStatus] = useState("");
  useEffect(() => {
    latest.current = items;
  }, [items]);

  const announce = (next: T[], id: string) => {
    const i = next.findIndex((x) => x.id === id);
    setStatus(`${label(next[i]!)} is now ${i + 1} of ${next.length}.`);
  };

  const step = (index: number, by: number) => {
    const id = items[index]!.id;
    const next = move(items, index, index + by);
    onChange(next);
    onCommit?.(next);
    announce(next, id);
    // At either end the pressed button becomes disabled, so hand focus to its partner.
    requestAnimationFrame(() => {
      const row = list.current?.children[index + by];
      const [up, down] = row?.querySelectorAll<HTMLButtonElement>("[data-step]") ?? [];
      const target = by < 0 ? up : down;
      (target?.disabled ? (by < 0 ? down : up) : target)?.focus();
    });
  };

  const startDrag = (id: string) => {
    const before = latest.current;
    setDragging(id);
    const onMove = (e: PointerEvent) => {
      const rows = [...(list.current?.children ?? [])];
      const from = latest.current.findIndex((x) => x.id === id);
      const middle = (i: number) => {
        const r = rows[i]!.getBoundingClientRect();
        return r.top + r.height / 2;
      };
      let to = from;
      while (to > 0 && e.clientY < middle(to - 1)) to--;
      while (to < rows.length - 1 && e.clientY > middle(to + 1)) to++;
      if (to !== from) {
        latest.current = move(latest.current, from, to);
        onChange(latest.current);
      }
    };
    const stop = (save: boolean) => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onCancel);
      setDragging(null);
      if (!save) return onChange(before);
      if (latest.current !== before) {
        onCommit?.(latest.current);
        announce(latest.current, id);
      }
    };
    const onUp = () => stop(true);
    const onCancel = () => stop(false);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onCancel);
  };

  const stepButton =
    "flex size-11 items-center justify-center rounded-sm text-navy hover:bg-columbia/50 disabled:text-[#a3afbe] disabled:hover:bg-transparent sm:size-9";
  return (
    <>
      <ol ref={list} className="divide-y divide-line border-y border-line">
        {items.map((item, i) => (
          <li key={item.id} className={`flex items-start gap-2 bg-white py-3 sm:gap-3 ${dragging === item.id ? "relative z-10 shadow-lg" : ""}`}>
            <div className="flex shrink-0 flex-col items-center sm:flex-row">
              <span
                aria-hidden="true"
                title="Drag to reorder"
                onPointerDown={(e) => {
                  if (e.button !== 0) return;
                  e.preventDefault();
                  startDrag(item.id);
                }}
                className="flex size-9 cursor-grab touch-none items-center justify-center text-[#64748b] select-none active:cursor-grabbing"
              >
                <svg width="12" height="18" fill="currentColor">
                  {[3, 9, 15].flatMap((y) => [2.5, 9.5].map((x) => <circle key={`${x}${y}`} cx={x} cy={y} r="1.6" />))}
                </svg>
              </span>
              <button type="button" data-step disabled={i === 0} onClick={() => step(i, -1)} className={stepButton} aria-label={`Move ${label(item)} up`}>
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="M7 12V2M2.5 6.5 7 2l4.5 4.5" /></svg>
              </button>
              <button type="button" data-step disabled={i === items.length - 1} onClick={() => step(i, 1)} className={stepButton} aria-label={`Move ${label(item)} down`}>
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="M7 2v10M2.5 7.5 7 12l4.5-4.5" /></svg>
              </button>
            </div>
            <div className="min-w-0 flex-1">{children(item, i)}</div>
          </li>
        ))}
      </ol>
      <p role="status" className="sr-only">{status}</p>
    </>
  );
}
