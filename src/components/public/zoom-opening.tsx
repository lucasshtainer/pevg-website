"use client";
import { useEffect, useRef } from "react";
import logo from "@/assets/logo.webp";
import { playOnScroll } from "./play-on-scroll";

/**
 * The fourth opening, and the shortest. The logo stands face on. Scrolling expands it outward, straight
 * through the eye of the lion, and the page is on the other side.
 */
const TIMING = { alone: 1700, fastest: 850, scroll: 1500, fade: 60 };

// The eye, measured in the pixels of logo.webp: its middle, its inner edge, and how far the edge is at its nearest.
const EYE = { x: 277, y: 240.5, near: 27 };
const EDGE = "M220 249C229 224 256 199.5 302 199.5C322 201 330 214 329.5 228C329 246 323 262 311.5 272C301 279.5 288 281 277 280.6C254 279.5 232 266 220 249Z";

const smooth = (t: number) => {
  const k = Math.min(1, Math.max(0, t));
  return k * k * (3 - 2 * k);
};

export function ZoomOpening() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const mark = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const g = canvas.current?.getContext("2d");
    const eye = new Path2D(EDGE);
    let w = 0;
    let h = 0;
    let ratio = 1;
    let from = { x: 0, y: 0, scale: 1 };

    const draw = (done: number) => {
      const img = mark.current;
      if (!g || !img) return;
      // Growing by the same share each moment looks like moving forward at a steady speed.
      const pace = done * 0.45 + smooth(done) * 0.55;
      const last = (Math.hypot(w, h) / 2 / EYE.near) * 1.04;
      const scale = from.scale * (last / from.scale) ** pace;
      // The eye drifts to the middle of the screen on the way.
      const drift = smooth(done / 0.6);
      const x = from.x + (w / 2 - from.x) * drift;
      const y = from.y + (h / 2 - from.y) * drift;

      g.setTransform(ratio, 0, 0, ratio, 0, 0);
      g.globalCompositeOperation = "source-over";
      g.fillStyle = "#fff";
      g.fillRect(0, 0, w, h);
      g.setTransform(ratio * scale, 0, 0, ratio * scale, ratio * (x - EYE.x * scale), ratio * (y - EYE.y * scale));
      g.imageSmoothingQuality = "high";
      g.drawImage(img, 0, 0, logo.width, logo.height);
      // The pupil opens first. After that the whole eye is a window onto the page.
      const open = smooth(done / 0.3);
      if (open > 0) {
        g.save();
        g.clip(eye);
        g.globalCompositeOperation = "destination-out";
        g.beginPath();
        g.ellipse(EYE.x, EYE.y - 8 * (1 - open), 66 * open, 56 * open, 0, 0, Math.PI * 2);
        g.fill();
        g.restore();
      }
    };

    const lay = () => {
      const at = mark.current?.getBoundingClientRect();
      if (!canvas.current || !at) return;
      w = window.innerWidth;
      h = window.innerHeight;
      ratio = Math.min(2, window.devicePixelRatio || 1);
      canvas.current.width = Math.round(w * ratio);
      canvas.current.height = Math.round(h * ratio);
      const scale = at.width / logo.width;
      from = { x: at.left + EYE.x * scale, y: at.top + EYE.y * scale, scale };
      draw(0);
    };

    return playOnScroll("zoom", TIMING, { can: () => !!g && !!mark.current?.naturalWidth, lay, draw });
  }, []);

  return (
    <div className="opening-screen fixed inset-0 z-50 touch-none overflow-hidden text-navy select-none" aria-hidden="true">
      <div className="paint-sheet absolute inset-0 flex items-center justify-center bg-white">
        {/* eslint-disable-next-line @next/next/no-img-element -- drawn onto the canvas from this exact file */}
        <img ref={mark} src={logo.src} width={logo.width} height={logo.height} alt="" className="h-60 w-auto sm:h-[min(22rem,46svh)]" />
        <svg width="14" height="26" viewBox="0 0 14 26" fill="none" stroke="currentColor" strokeWidth="1.5" className="absolute bottom-20 sm:bottom-9">
          <path d="M7 0v24M1.5 18.5 7 24l5.5-5.5" />
        </svg>
      </div>
      <canvas ref={canvas} className="paint-canvas absolute inset-0 size-full" />
    </div>
  );
}
