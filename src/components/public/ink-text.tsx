"use client";
import { useEffect, useRef } from "react";

/** The introduction inks in word by word as it is read down the screen. Complete without JavaScript. */
export function InkText({ text, className = "" }: { text: string; className?: string }) {
  const block = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const el = block.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const words = [...el.children] as HTMLElement[];
    const last: string[] = [];
    let frame = 0;
    const update = () => {
      frame = 0;
      const box = el.getBoundingClientRect();
      const screen = window.innerHeight;
      // Starts as the block enters and is finished while it is still in the upper half.
      const p = (screen * 0.92 - box.top) / (screen * 0.42 + box.height);
      // The palest step still passes AA contrast.
      words.forEach((word, i) => {
        const k = Math.min(1, Math.max(0, p * (words.length + 8) - i) / 8);
        const next = (0.64 + k * 0.36).toFixed(2);
        if (next !== last[i]) word.style.opacity = last[i] = next;
      });
    };
    const queue = () => {
      frame ||= requestAnimationFrame(update);
    };
    const clear = () => words.forEach((word) => (word.style.opacity = ""));
    update();
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    window.addEventListener("beforeprint", clear);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", queue);
      window.removeEventListener("resize", queue);
      window.removeEventListener("beforeprint", clear);
    };
  }, [text]);

  return (
    <p ref={block} className={className}>
      {text.split(/(\s+)/).map((word, i) => (word.trim() ? <span key={i}>{word}</span> : word))}
    </p>
  );
}
