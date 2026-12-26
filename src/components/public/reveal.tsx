"use client";
import { usePathname } from "next/navigation";
import { useEffect } from "react";

/** Fades in sections as they arrive. Anything already on screen, or without JavaScript, is never hidden. */
export function Reveal() {
  const path = usePathname();
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const waiting = [...document.querySelectorAll("[data-reveal]")].filter((el) => el.getBoundingClientRect().top > window.innerHeight * 0.95);
    const show = (el: Element) => {
      el.classList.remove("is-waiting");
      watcher.unobserve(el);
    };
    const watcher = new IntersectionObserver(
      (entries) => {
        // Also show anything a jump has already scrolled past.
        for (const e of entries) if (e.isIntersecting || e.boundingClientRect.top < 0) show(e.target);
      },
      { rootMargin: "0px 0px -8% 0px" },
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
