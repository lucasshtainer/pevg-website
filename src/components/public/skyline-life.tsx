"use client";
import { useEffect } from "react";

/**
 * The layers of the drawing drift apart a little with the mouse and the scroll.
 * Everything moves with transforms, and the loop stops as soon as things settle.
 */
export function SkylineLife() {
  useEffect(() => {
    const box = document.getElementById("skyline");
    if (!box) return;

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
    let drift = 0;
    let goal = 0;
    let scroll = 0;
    let frame = 0;

    const tick = () => {
      frame = 0;
      const gap = goal - drift;
      const moving = Math.abs(gap) > 0.002;
      drift = moving ? drift + gap * 0.07 : goal;
      for (const { el, depth } of layers) {
        // Near layers follow the mouse more. Far ones sink more slowly as the page scrolls.
        el.style.transform = `translate3d(${(-drift * depth).toFixed(2)}px, ${(scroll * (0.16 - depth * 0.012)).toFixed(2)}px, 0)`;
      }
      if (moving && onScreen && !document.hidden) queue();
    };
    const queue = () => {
      frame ||= requestAnimationFrame(tick);
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || document.documentElement.classList.contains("opening")) return;
      const area = box.getBoundingClientRect();
      goal = ((e.clientX - area.left) / area.width) * 2 - 1;
      queue();
    };
    const onLeave = () => {
      goal = 0;
      queue();
    };
    const onScroll = () => {
      if (!onScreen) return;
      scroll = Math.min(window.scrollY, 1200);
      queue();
    };
    const wide = window.matchMedia("(min-width: 40rem)").matches;
    box.addEventListener("pointermove", onMove);
    box.addEventListener("pointerleave", onLeave);
    if (wide) {
      window.addEventListener("scroll", onScroll, { passive: true });
      onScroll();
    }
    return () => {
      stopPause();
      cancelAnimationFrame(frame);
      box.removeEventListener("pointermove", onMove);
      box.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);
  return null;
}
