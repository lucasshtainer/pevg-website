"use client";
import { useEffect, useRef } from "react";

/** Rising lines behind the recruiting banner. They part around the pointer. */
export function Lines({ className = "" }: { className?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = canvas.current;
    const area = el?.parentElement;
    const g = el?.getContext("2d");
    if (!el || !area || !g) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const ink = getComputedStyle(document.documentElement).getPropertyValue("--color-columbia").trim();
    let w = 0;
    let h = 0;
    let frame = 0;
    let onScreen = false;
    let drawn = still ? 1 : 0;
    let time = 0;
    let last = 0;
    const pointer = { x: 0, y: 0, tx: 0, ty: 0, pull: 0, goal: 0 };

    const draw = () => {
      g.clearRect(0, 0, w, h);
      const count = w < 640 ? 16 : 30;
      const step = w < 640 ? 10 : 12;
      g.strokeStyle = ink;
      g.lineWidth = 1;
      for (let i = 0; i < count; i++) {
        const k = i / (count - 1);
        const end = Math.min(1, Math.max(0, drawn * 1.5 - (1 - k) * 0.5));
        if (!end) continue;
        g.globalAlpha = 0.2 + 0.5 * k;
        g.beginPath();
        for (let x = 0; x <= w * end + step; x += step) {
          const t = x / w;
          // Level at first, then a climb. The bundle opens as it rises.
          const climb = Math.max(0, t - 0.16) ** 2.2 * 1.75;
          const open = 0.05 + t ** 2 * 0.62;
          let y = h * (0.87 - climb * (0.55 + k * 0.62) + (0.5 - k) * open * 0.42);
          y += Math.sin(t * 5 + time * 0.5 + k * 2.6) * h * 0.012 * (0.3 + t);
          if (pointer.pull > 0.001) {
            const dx = (x - pointer.x) / 150;
            const dy = y - pointer.y;
            y += (dy / 95) * 78 * pointer.pull * Math.exp(-dx * dx) * Math.exp(-((dy / 95) ** 2));
          }
          if (x) g.lineTo(x, y);
          else g.moveTo(x, y);
        }
        g.stroke();
      }
    };
    const tick = (stamp: number) => {
      frame = 0;
      const dt = Math.min(0.05, last ? (stamp - last) / 1000 : 0.016);
      last = stamp;
      time += dt;
      drawn = Math.min(1, drawn + dt / 1.7);
      pointer.x += (pointer.tx - pointer.x) * 0.14;
      pointer.y += (pointer.ty - pointer.y) * 0.14;
      pointer.pull += (pointer.goal - pointer.pull) * 0.09;
      draw();
      run();
    };
    const run = () => {
      if (!still && onScreen && !document.hidden) frame ||= requestAnimationFrame(tick);
    };
    const resize = () => {
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      w = area.clientWidth;
      h = area.clientHeight;
      el.width = w * ratio;
      el.height = h * ratio;
      g.setTransform(ratio, 0, 0, ratio, 0, 0);
      draw();
    };
    const watcher = new IntersectionObserver(([entry]) => {
      onScreen = entry?.isIntersecting ?? false;
      last = 0;
      run();
    });
    const sizes = new ResizeObserver(resize);
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const box = area.getBoundingClientRect();
      pointer.tx = e.clientX - box.left;
      pointer.ty = e.clientY - box.top;
      if (!pointer.goal && pointer.pull < 0.05) [pointer.x, pointer.y] = [pointer.tx, pointer.ty];
      pointer.goal = 1;
    };
    const onLeave = () => (pointer.goal = 0);
    const onVisible = () => {
      last = 0;
      run();
    };
    watcher.observe(area);
    sizes.observe(area);
    area.addEventListener("pointermove", onMove);
    area.addEventListener("pointerleave", onLeave);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelAnimationFrame(frame);
      watcher.disconnect();
      sizes.disconnect();
      area.removeEventListener("pointermove", onMove);
      area.removeEventListener("pointerleave", onLeave);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  return <canvas ref={canvas} className={`absolute inset-0 size-full ${className}`} aria-hidden="true" />;
}
