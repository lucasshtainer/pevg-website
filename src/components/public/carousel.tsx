"use client";
import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from "react";
import { Arrow } from "./ui";

/** Stacked cards with the neighbors peeking out. One card shows alone, with no controls. */
export function Carousel({ label, items, titles }: { label: string; items: ReactNode[]; titles: string[] }) {
  const [index, setIndex] = useState(0);
  const [ready, setReady] = useState(false);
  const [moved, setMoved] = useState(false);
  const from = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(false);
  const count = items.length;
  const current = Math.min(index, count - 1);

  useEffect(() => {
    const frame = requestAnimationFrame(() => setReady(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  const go = (to: number) => {
    if (to < 0 || to >= count || to === current) return;
    setIndex(to);
    setMoved(true);
  };

  if (count === 1) return <div className="max-w-3xl">{items[0]}</div>;

  const round =
    "flex size-12 items-center justify-center rounded-full border border-navy text-navy transition-colors duration-200 hover:bg-navy hover:text-white disabled:border-line disabled:text-[#8593a6] disabled:hover:bg-transparent";
  return (
    <div
      role="group"
      aria-roledescription="carousel"
      aria-label={label}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") go(current + 1);
        else if (e.key === "ArrowLeft") go(current - 1);
        else return;
        e.preventDefault();
      }}
    >
      {/* Room at the sides for the neighbors; clip hides them past the edge of the section. */}
      <div className="overflow-x-clip px-5 py-2 [--peek:6%] sm:px-14">
        <ul
          className={`deck ${ready ? "is-ready" : ""}`}
          onPointerDown={(e) => {
            swiped.current = false;
            if (e.pointerType !== "mouse" || e.button === 0) from.current = { x: e.clientX, y: e.clientY };
          }}
          onPointerUp={(e) => {
            const start = from.current;
            from.current = null;
            if (!start) return;
            const dx = e.clientX - start.x;
            if (Math.abs(dx) < 45 || Math.abs(dx) < Math.abs(e.clientY - start.y)) return;
            swiped.current = true;
            go(current + (dx < 0 ? 1 : -1));
          }}
          onPointerCancel={() => (from.current = null)}
          onDragStart={(e) => e.preventDefault()}
          onClickCapture={(e) => {
            // A mouse swipe that ends on a link should not open it.
            if (!swiped.current) return;
            e.preventDefault();
            e.stopPropagation();
            swiped.current = false;
          }}
        >
          {items.map((item, i) => {
            const offset = i - current;
            const near = Math.max(-2, Math.min(2, offset));
            const style = {
              "--o": near,
              "--s": 1 - Math.abs(near) * 0.07,
              "--a": Math.abs(offset) > 1 ? 0 : 1,
              "--z": 10 - Math.abs(near),
            } as CSSProperties;
            return (
              <li key={i} style={style} inert={ready && offset !== 0} aria-label={`${i + 1} of ${count}: ${titles[i]}`} className="relative flex">
                {item}
                {/* Neighbors are tinted so the front card reads clearly. */}
                <span className={`pointer-events-none absolute inset-0 bg-columbia transition-opacity duration-500 ${ready && offset !== 0 ? "opacity-60" : "opacity-0"}`} />
              </li>
            );
          })}
        </ul>
      </div>
      {ready && (
        <div className="mt-5 flex items-center justify-center gap-5 font-sans">
          <button type="button" className={round} onClick={() => go(current - 1)} disabled={current === 0} aria-label="Previous">
            <Arrow back />
          </button>
          <span className="min-w-14 text-center text-navy tabular-nums" aria-hidden="true">
            {current + 1} of {count}
          </span>
          <button type="button" className={round} onClick={() => go(current + 1)} disabled={current === count - 1} aria-label="Next">
            <Arrow />
          </button>
        </div>
      )}
      <p className="sr-only" role="status">{moved ? `${current + 1} of ${count}: ${titles[current]}` : ""}</p>
    </div>
  );
}
