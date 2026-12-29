"use client";
import { useEffect, useRef } from "react";
import logo from "@/assets/logo.webp";
import { playOnScroll } from "./play-on-scroll";

/**
 * The fifth opening. The logo stands face on. Scrolling draws a chart that climbs across the screen, with bars
 * rising under it. At the top the screen comes apart along the line, logo and all, and the page is behind it.
 * The chart is a drawing, not data, so it has no numbers.
 */
const TIMING = { alone: 2100, fastest: 1050, scroll: 1900, fade: 60 };
const SPLIT = 0.56; // the line is finished and the halves begin to part

// How far up each step is, from 0 to 1. It climbs, with the setbacks a real one has.
const CLIMB = [0, 0.05, 0.02, 0.09, 0.15, 0.11, 0.2, 0.17, 0.26, 0.33, 0.28, 0.24, 0.35, 0.43, 0.39, 0.5, 0.57, 0.52, 0.48, 0.6, 0.68, 0.63, 0.74, 0.7, 0.8, 0.88, 0.83, 0.93, 1];
const BARS = [3, 5, 4, 6, 8, 5, 7, 6, 9, 8, 6, 7, 10, 9, 8, 12, 11, 9, 10, 13, 12, 10, 14, 12, 15, 14, 13, 17];

const clamp = (t: number) => Math.min(1, Math.max(0, t));
const smooth = (t: number) => clamp(t) ** 2 * (3 - 2 * clamp(t));

export function ChartOpening() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const mark = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const g = canvas.current?.getContext("2d");
    let w = 0;
    let h = 0;
    let ratio = 1;
    let at = { x: 0, y: 0, w: 0, h: 0 };
    let points: [number, number][] = [];

    /** The line up to a share of its way across. */
    const line = (path: Path2D, share: number) => {
      const last = share * (points.length - 1);
      points.forEach(([x, y], i) => {
        if (i <= last) return i ? path.lineTo(x, y) : path.moveTo(x, y);
        if (i - 1 < last) path.lineTo(...tip(share));
      });
      return path;
    };
    const tip = (share: number): [number, number] => {
      const k = share * (points.length - 1);
      const i = Math.min(points.length - 2, Math.floor(k));
      const [ax, ay] = points[i]!;
      const [bx, by] = points[i + 1]!;
      return [ax + (bx - ax) * (k - i), ay + (by - ay) * (k - i)];
    };

    const sheet = (drawn: number) => {
      if (!g || !mark.current) return;
      g.fillStyle = "#fff";
      g.fillRect(-w, -h, w * 3, h * 3);
      if (drawn > 0) {
        // Under the line: a light tint and the bars, both no further than the line has come.
        const area = line(new Path2D(), drawn);
        area.lineTo(tip(drawn)[0], h * 2);
        area.lineTo(points[0]![0], h * 2);
        g.fillStyle = "#eaf4fa";
        g.fill(area);
        const step = points[1]![0] - points[0]![0];
        g.fillStyle = "#b9d9eb";
        BARS.forEach((size, i) => {
          const grown = smooth((drawn * BARS.length - i) / 3);
          const tall = h * 0.017 * size * grown;
          g.fillRect(points[i]![0] + step * 0.2, h - tall, step * 0.6, tall + h);
        });
      }
      g.drawImage(mark.current, at.x, at.y, at.w, at.h);
    };
    const ink = (path: Path2D, thick: number) => {
      if (!g) return;
      g.lineJoin = g.lineCap = "round";
      g.strokeStyle = "#fff";
      g.lineWidth = thick * 3;
      g.stroke(path);
      g.strokeStyle = "#1d4f91";
      g.lineWidth = thick;
      g.stroke(path);
    };

    const draw = (done: number) => {
      if (!g) return;
      const drawn = clamp(done / SPLIT) ** 1.15;
      const thick = w < 640 ? 3.5 : 5;
      g.setTransform(ratio, 0, 0, ratio, 0, 0);
      g.clearRect(0, 0, w, h);
      if (done < SPLIT) {
        sheet(drawn);
        ink(line(new Path2D(), drawn), thick);
        if (drawn > 0) {
          const [x, y] = tip(drawn);
          g.beginPath();
          g.arc(x, y, thick * 1.9, 0, Math.PI * 2);
          g.fillStyle = "#0b1f3a";
          g.fill();
        }
        return;
      }
      // Slow to let go, then quick, like a door that was stuck.
      const apart = ((done - SPLIT) / (1 - SPLIT)) ** 2.1;
      const whole = line(new Path2D(), 1);
      for (const side of [-1, 1]) {
        g.save();
        g.translate(side * apart * w * 0.1, side * apart * h * 1.12);
        const half = line(new Path2D(), 1);
        half.lineTo(w * 1.4, side * h * 3);
        half.lineTo(-w * 0.4, side * h * 3);
        half.closePath();
        g.save();
        g.clip(half);
        sheet(1);
        g.restore();
        ink(whole, thick);
        g.restore();
      }
    };

    const lay = () => {
      const box = mark.current?.getBoundingClientRect();
      if (!canvas.current || !box) return;
      w = window.innerWidth;
      h = window.innerHeight;
      ratio = Math.min(2, window.devicePixelRatio || 1);
      canvas.current.width = Math.round(w * ratio);
      canvas.current.height = Math.round(h * ratio);
      at = { x: box.left, y: box.top, w: box.width, h: box.height };
      // It starts and ends a little outside the screen, so the halves still reach the edges as they part.
      // Phones are narrow, so the climb is gentler there and does not turn into a wall.
      const [low, rise] = w < 640 ? [0.8, 0.6] : [0.95, 0.9];
      points = CLIMB.map((up, i) => [-w * 0.12 + (w * 1.24 * i) / (CLIMB.length - 1), h * (low - up * rise)]);
      draw(0);
    };

    return playOnScroll("chart", TIMING, { can: () => !!g && !!mark.current?.naturalWidth, lay, draw });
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
