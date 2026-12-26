"use client";
import { useEffect, useRef, useState } from "react";

const ZOOM = 1.45;

/**
 * Two small responses to the visitor: the layers of the drawing drift apart with the
 * pointer and the scroll, and a magnifying glass shows the same city at night.
 * Everything moves with transforms, and the loop stops as soon as things settle.
 */
export function SkylineLife({ stars }: { stars: string }) {
  const lens = useRef<HTMLDivElement>(null);
  const [used, setUsed] = useState(false);

  useEffect(() => {
    const glass = lens.current;
    const box = glass?.parentElement;
    if (!glass || !box) return;

    // Nothing in the drawing moves while nobody can see it.
    let onScreen = true;
    const pause = () => box.classList.toggle("is-paused", !onScreen || document.hidden);
    const watcher = new IntersectionObserver(([entry]) => {
      onScreen = entry?.isIntersecting ?? true;
      pause();
    });
    watcher.observe(box);
    document.addEventListener("visibilitychange", pause);
    const stopPause = () => {
      watcher.disconnect();
      document.removeEventListener("visibilitychange", pause);
    };
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return stopPause;

    const layers = [...box.querySelectorAll<SVGElement>(".layer")].map((el) => ({ el, depth: Number(el.dataset.depth) }));
    const now = { drift: 0, scroll: 0, x: 0, y: 0 };
    const goal = { ...now };
    let frame = 0;
    let shown = false;
    let size = { w: 0, h: 0, r: 0 };
    const measure = () => {
      size = { w: box.clientWidth, h: box.clientHeight, r: glass.clientWidth / 2 };
      glass.style.setProperty("--w", `${size.w * ZOOM}px`);
      glass.style.setProperty("--h", `${size.h * ZOOM}px`);
    };

    const tick = () => {
      frame = 0;
      let moving = false;
      for (const key of ["drift", "scroll", "x", "y"] as const) {
        const gap = goal[key] - now[key];
        if (Math.abs(gap) > (key === "drift" ? 0.002 : 0.1)) {
          now[key] += gap * (key === "drift" ? 0.07 : 0.2);
          moving = true;
        } else now[key] = goal[key];
      }
      for (const { el, depth } of layers) {
        // Near layers follow the pointer more. Far ones sink more slowly as the page scrolls.
        el.style.transform = `translate3d(${(-now.drift * depth).toFixed(2)}px, ${(now.scroll * (0.16 - depth * 0.012)).toFixed(2)}px, 0)`;
      }
      const inner = glass.firstElementChild!.firstElementChild as HTMLElement | null;
      glass.style.transform = `translate3d(${(now.x - size.r).toFixed(1)}px, ${(now.y - size.r).toFixed(1)}px, 0)`;
      if (inner) inner.style.transform = `translate3d(${(size.r - now.x * ZOOM).toFixed(1)}px, ${(size.r - now.y * ZOOM).toFixed(1)}px, 0)`;
      if (moving && onScreen && !document.hidden) queue();
    };
    const queue = () => {
      frame ||= requestAnimationFrame(tick);
    };

    const onMove = (e: PointerEvent) => {
      if (document.documentElement.classList.contains("opening")) return;
      const area = box.getBoundingClientRect();
      goal.drift = ((e.clientX - area.left) / area.width) * 2 - 1;
      goal.x = e.clientX - area.left;
      // On a phone the glass sits above the finger, not under it.
      goal.y = e.clientY - area.top - (e.pointerType === "mouse" ? 0 : size.r * 0.9);
      if (!shown) {
        shown = true;
        measure();
        if (e.pointerType !== "mouse") goal.y = e.clientY - area.top - size.r * 0.9;
        now.x = goal.x;
        now.y = goal.y;
        setUsed(true);
        glass.classList.add("is-on");
      }
      queue();
    };
    const onLeave = () => {
      shown = false;
      goal.drift = 0;
      glass.classList.remove("is-on");
      queue();
    };
    const onScroll = () => {
      if (!onScreen) return;
      goal.scroll = Math.min(window.scrollY, 1200);
      now.scroll = goal.scroll; // the scroll is already smooth
      queue();
    };
    const wide = window.matchMedia("(min-width: 40rem)").matches;
    box.addEventListener("pointermove", onMove);
    box.addEventListener("pointerleave", onLeave);
    box.addEventListener("pointercancel", onLeave);
    window.addEventListener("resize", measure);
    if (wide) window.addEventListener("scroll", onScroll, { passive: true });
    measure();
    if (wide) onScroll();
    return () => {
      stopPause();
      cancelAnimationFrame(frame);
      box.removeEventListener("pointermove", onMove);
      box.removeEventListener("pointerleave", onLeave);
      box.removeEventListener("pointercancel", onLeave);
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  return (
    <div ref={lens} className="lens" aria-hidden="true">
      <div className="lens-glass">
        {used && (
          <div className="lens-view">
            {/* The drawing is reused, not repeated: only the color variables differ. */}
            <svg viewBox="0 0 1600 540" preserveAspectRatio="xMidYMax slice" className="is-night">
              <path d={stars} fill="var(--lit)" />
              <path d="M1112 66a21 21 0 1 0 17 33a17 17 0 1 1 -17 -33z" fill="var(--lit)" />
              <use href="#sk-far" />
              <use href="#sk-middle" />
              <use href="#sk-front" />
            </svg>
          </div>
        )}
      </div>
    </div>
  );
}
