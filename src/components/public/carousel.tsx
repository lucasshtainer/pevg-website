"use client";
import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from "react";
import { Arrow } from "./ui";

/** A stack of cards you can push aside: the front one follows the finger, the others fan out behind. One card shows alone, with no controls. */
export function Carousel({ label, items, titles }: { label: string; items: ReactNode[]; titles: string[] }) {
  const [index, setIndex] = useState(0);
  const [ready, setReady] = useState(false);
  const [moved, setMoved] = useState(false);
  const from = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(false);
  const deck = useRef<HTMLUListElement>(null);
  const count = items.length;
  const current = Math.min(index, count - 1);

  useEffect(() => {
    const frame = requestAnimationFrame(() => setReady(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  const drag = (dx: number | null) => {
    const el = deck.current;
    if (!el) return;
    el.classList.toggle("is-held", dx !== null);
    // Pull gently past the first and last card, so the end can be felt.
    const end = dx !== null && ((dx > 0 && current === 0) || (dx < 0 && current === count - 1));
    el.style.setProperty("--drag", ((dx ?? 0) * (end ? 0.25 : 1)).toFixed(1));
  };

  const go = (to: number) => {
    if (to < 0 || to >= count || to === current) return;
    setIndex(to);
    setMoved(true);
  };

  if (count === 1) return <div className="max-w-2xl">{items[0]}</div>;

  const round =
    "btn flex size-13 items-center justify-center rounded-full border border-navy text-navy [--fill:var(--color-navy)] enabled:hover:text-white disabled:border-navy/25 disabled:text-navy/45 disabled:[--fill:transparent]";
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
      {/* Room at the sides for the neighbors. The section around it hides what goes past its edge. */}
      <div className="px-6 pt-3 pb-9 [--peek:5.5%] [--tilt:1.6deg] sm:px-[14%] sm:[--peek:7%] sm:[--tilt:2deg]">
        <ul
          ref={deck}
          className={`deck ${ready ? "is-ready" : ""}`}
          onPointerDown={(e) => {
            swiped.current = false;
            if (e.pointerType !== "mouse" || e.button === 0) from.current = { x: e.clientX, y: e.clientY };
          }}
          onPointerMove={(e) => {
            const start = from.current;
            if (!start || !ready) return;
            const dx = e.clientX - start.x;
            if (!deck.current?.classList.contains("is-held")) {
              if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(e.clientY - start.y)) return;
              e.currentTarget.setPointerCapture(e.pointerId);
            }
            swiped.current = true;
            drag(dx);
          }}
          onPointerUp={(e) => {
            const start = from.current;
            from.current = null;
            if (!start) return;
            drag(null);
            const dx = e.clientX - start.x;
            if (Math.abs(dx) < 45 || Math.abs(dx) < Math.abs(e.clientY - start.y)) return;
            swiped.current = true;
            go(current + (dx < 0 ? 1 : -1));
          }}
          onPointerCancel={() => {
            from.current = null;
            drag(null);
          }}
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
              "--far": Math.abs(near),
              "--a": Math.abs(offset) > 2 ? 0 : 1,
              "--z": 10 - Math.abs(near),
            } as CSSProperties;
            return (
              <li key={i} style={style} inert={ready && offset !== 0} aria-label={`${i + 1} of ${count}: ${titles[i]}`} className="relative flex">
                {item}
                {/* Cards further back sit in shade. */}
                <span className="deck-shade" />
              </li>
            );
          })}
        </ul>
      </div>
      {ready && (
        <div className="flex items-center justify-center gap-5 font-sans">
          <button type="button" className={round} onClick={() => go(current - 1)} disabled={current === 0} aria-label="Previous">
            <span><Arrow back /></span>
          </button>
          <span className="min-w-14 text-center text-navy tabular-nums" aria-hidden="true">
            {current + 1} of {count}
          </span>
          <button type="button" className={round} onClick={() => go(current + 1)} disabled={current === count - 1} aria-label="Next">
            <span><Arrow /></span>
          </button>
        </div>
      )}
      <p className="sr-only" role="status">{moved ? `${current + 1} of ${count}: ${titles[current]}` : ""}</p>
    </div>
  );
}
