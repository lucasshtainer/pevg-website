"use client";
import { type ReactNode, useEffect, useRef } from "react";

/** Lifts the wordmark from behind the city as the end of the page scrolls in. */
export function FooterRise({ children }: { children: ReactNode }) {
  const stage = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = stage.current;
    const mark = el?.firstElementChild as HTMLElement | null;
    if (!el || !mark || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const box = el.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (window.innerHeight - box.top) / box.height));
      mark.style.transform = `translate3d(0, ${((1 - p) ** 1.4 * 62).toFixed(2)}%, 0)`;
    };
    const queue = () => {
      frame ||= requestAnimationFrame(update);
    };
    const pause = new IntersectionObserver(([entry]) => {
      el.classList.toggle("is-paused", !entry?.isIntersecting);
      queue();
    });
    pause.observe(el);
    update();
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    return () => {
      pause.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", queue);
      window.removeEventListener("resize", queue);
    };
  }, []);
  return <div ref={stage} className="footer-stage" aria-hidden="true">{children}</div>;
}
