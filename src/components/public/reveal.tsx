"use client";
import { usePathname } from "next/navigation";
import { useEffect } from "react";

/**
 * Plays each section in as it arrives: its rule draws across, the heading rises, the rest
 * fades. Anything already on screen, or without JavaScript, is never hidden.
 * Also tells list rows which edge the pointer came in by, so their color follows it.
 */
export function Reveal() {
  const path = usePathname();
  useEffect(() => {
    const onOver = (e: PointerEvent) => {
      const row = e.target instanceof Element ? e.target.closest<HTMLElement>(".row") : null;
      if (!row || (e.relatedTarget instanceof Node && row.contains(e.relatedTarget))) return;
      const box = row.getBoundingClientRect();
      row.dataset.edge = e.clientY < box.top + box.height / 2 ? "top" : "bottom";
    };
    document.addEventListener("pointerover", onOver);
    document.addEventListener("pointerout", onOver);
    return () => {
      document.removeEventListener("pointerover", onOver);
      document.removeEventListener("pointerout", onOver);
    };
  }, []);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const waiting = [...document.querySelectorAll("[data-reveal]")].filter((el) => el.getBoundingClientRect().top > window.innerHeight * 0.95);
    const show = (el: Element) => {
      el.classList.remove("is-waiting");
      watcher.unobserve(el);
    };
    const watcher = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) show(e.target);
      },
      // The area reaches far above the screen, so a jump past a section shows it too.
      { rootMargin: "1000000px 0px -10% 0px" },
    );
    for (const el of waiting) {
      el.classList.add("is-waiting");
      watcher.observe(el);
    }
    const showAll = () => waiting.forEach(show);
    window.addEventListener("beforeprint", showAll);
    return () => {
      watcher.disconnect();
      waiting.forEach((el) => el.classList.remove("is-waiting"));
      window.removeEventListener("beforeprint", showAll);
    };
  }, [path]);
  return null;
}
