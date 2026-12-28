"use client";
import { useEffect, useRef } from "react";
import logo from "@/assets/logo.webp";
import { SEEN_KEY } from "./opening-script";

declare global {
  interface Window {
    __pevgOpening?: boolean;
  }
}

// Timeline in milliseconds from the first input.
const DOTS_START = 300;
const FLIGHT = 1350;
const LAND = 1560;
const END = 2050;
const GIVE_UP = 3000;
const MARK_SCALE = 1.6; // matches .opening-mark in globals.css

/** Set while the effect restarts, so a restart in development does not count as leaving. */
let leaving = 0;

type Point = { x: number; y: number };
type Spot = Point & { color: number };

type Ink = Point & { r: number; b: number };

const color = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(`--color-${name}`).trim();

/** Draws something offscreen and returns points where there is ink. */
function sample(w: number, h: number, step: number, draw: (g: CanvasRenderingContext2D) => void): Ink[] {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(w));
  canvas.height = Math.max(1, Math.round(h));
  const g = canvas.getContext("2d", { willReadFrequently: true });
  if (!g) return [];
  draw(g);
  const { data } = g.getImageData(0, 0, canvas.width, canvas.height);
  const points = [];
  for (let y = 0; y < canvas.height; y += step) {
    for (let x = 0; x < canvas.width; x += step) {
      const i = (y * canvas.width + x) * 4;
      // Ink is opaque and not white.
      if (data[i + 3]! > 110 && data[i]! < 225) points.push({ x, y, r: data[i]!, b: data[i + 2]! });
    }
  }
  return points;
}

function pick<T>(items: T[], count: number): T[] {
  if (items.length <= count) return items;
  for (let i = 0; i < count; i++) {
    const j = i + Math.floor(Math.random() * (items.length - i));
    [items[i], items[j]] = [items[j]!, items[i]!];
  }
  return items.slice(0, count);
}

function headlineSpots(): Spot[] {
  const h1 = document.querySelector<HTMLElement>("#headline");
  if (!h1) return [];
  const style = getComputedStyle(h1);
  const box = h1.getBoundingClientRect();
  // Ask the browser where every letter is, so wrapped phone headlines match too.
  const letters: { char: string; x: number; y: number }[] = [];
  const range = document.createRange();
  const texts = document.createTreeWalker(h1, NodeFilter.SHOW_TEXT);
  while (texts.nextNode()) {
    const node = texts.currentNode as Text;
    for (let i = 0; i < node.length; i++) {
      range.setStart(node, i);
      range.setEnd(node, i + 1);
      const r = range.getBoundingClientRect();
      if (r.width && node.data[i]!.trim()) letters.push({ char: node.data[i]!, x: r.left - box.left, y: r.top + r.height / 2 - box.top });
    }
  }
  const pad = 20;
  return sample(box.width + pad * 2, box.height + pad * 2, 2, (g) => {
    g.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    g.textBaseline = "alphabetic";
    const m = g.measureText("x");
    const drop = (m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2;
    for (const l of letters) g.fillText(l.char, l.x + pad, l.y + drop + pad);
  }).map((p) => ({ x: p.x + box.left - pad, y: p.y + box.top - pad, color: 0 }));
}

/** Every layer of the drawing as a picture, in order. Moving figures are left out: they appear on landing. */
async function skylineSpots(): Promise<Spot[]> {
  const area = document.getElementById("skyline");
  if (!area) return [];
  const box = area.getBoundingClientRect();
  const style = getComputedStyle(area);
  const layers = await Promise.all(
    [...area.querySelectorAll<SVGElement>(".layer:not(.is-life)")].map(async (svg) => {
      const at = svg.getBoundingClientRect();
      const copy = svg.cloneNode(true) as SVGElement;
      copy.setAttribute("xmlns", "http://www.w3.org/2000/svg");
      copy.setAttribute("width", String(at.width));
      copy.setAttribute("height", String(at.height));
      copy.querySelectorAll(".lights-far").forEach((el) => el.remove());
      const text = new XMLSerializer().serializeToString(copy).replace(/var\((--[a-z-]+)\)/g, (_, name) => style.getPropertyValue(name).trim());
      const image = new Image();
      image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(text)}`;
      await image.decode();
      return { image, at };
    }),
  );
  return sample(box.width, box.height, 2, (g) => {
    for (const { image, at } of layers) g.drawImage(image, at.left - box.left, at.top - box.top, at.width, at.height);
  }).map((p) => ({
    x: p.x + box.left,
    y: p.y + box.top,
    // Thin lines blend with the paper, so tell the inks apart by hue, not darkness.
    color: p.r > 130 ? 2 : 255 - p.b > (255 - p.r) * 0.66 ? 0 : 1,
  }));
}

export function Opening({ labels }: { labels: string[] }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const mark = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const root = document.documentElement;
    clearTimeout(leaving);
    if (!root.classList.contains("opening")) return;
    window.__pevgOpening = true;

    let started = 0;
    let frame = 0;
    let lastWheel = 0;
    let firstInput = 0;
    let timers: number[] = [];
    let targets: { headline: Spot[]; skyline: Spot[] } | null = null;

    const prepare = async () => {
      await document.fonts.ready;
      const skyline = await skylineSpots().catch(() => []);
      targets = { headline: headlineSpots(), skyline };
    };
    void prepare().catch(() => {});
    const onResize = () => {
      if (started) finish();
      else void prepare().catch(() => {});
    };

    function finish() {
      cancelAnimationFrame(frame);
      timers.forEach(clearTimeout);
      timers = [];
      root.classList.add("opened");
      root.classList.remove("opening", "opening-run", "opening-land");
      try {
        sessionStorage.setItem(SEEN_KEY, "1");
      } catch {}
      stopListening();
      window.dispatchEvent(new Event("pevg:opened"));
    }

    function start() {
      started = performance.now();
      try {
        sessionStorage.setItem(SEEN_KEY, "1");
      } catch {}
      root.classList.add("opening-run", "opened");
      // Timers, not frames, decide when it ends. A frozen canvas cannot trap anyone.
      timers = [window.setTimeout(() => root.classList.add("opening-land"), LAND), window.setTimeout(finish, END), window.setTimeout(finish, GIVE_UP)];
      try {
        fly();
      } catch {
        // Without canvas the blue still fades and the page appears.
      }
    }

    function fly() {
      const el = canvas.current;
      const label = mark.current;
      const g = el?.getContext("2d");
      if (!el || !label?.naturalWidth || !g || !targets) return;
      const w = window.innerWidth;
      const h = window.innerHeight;
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      el.width = w * ratio;
      el.height = h * ratio;
      g.scale(ratio, ratio);

      const phone = w < 640;
      const budget = phone ? 5200 : 17000;
      const visible = (s: Spot) => s.y < h + 20;
      const words = pick(targets.headline.filter(visible), Math.round(budget * 0.34));
      const lines = pick(targets.skyline.filter(visible), budget - words.length);
      const ends = [...words, ...lines].sort((a, b) => a.color - b.color);

      const markW = label.offsetWidth * MARK_SCALE;
      const markH = label.offsetHeight * MARK_SCALE;
      const starts = sample(markW, markH, 2, (c) => c.drawImage(label, 0, 0, markW, markH));
      if (!starts.length || !ends.length) return;

      const colors = [color("navy"), color("mid"), color("columbia")];
      // The three inks of the logo: black letters, navy and light blue brush strokes.
      const inks = ["#0a0a0a", "#0c2a50", "#6c97c4"];
      const dots = ends.map((end) => {
        const from = starts[Math.floor(Math.random() * starts.length)]!;
        const x = from.x + (w - markW) / 2;
        const y = from.y + (h - markH) / 2;
        // The logo comes apart, and each dot takes a curved way home.
        const bend = (Math.random() - 0.5) * 0.7;
        return {
          x,
          y,
          tx: end.x,
          ty: end.y,
          cx: (x + end.x) / 2 - (end.y - y) * bend + (Math.random() - 0.5) * 90,
          cy: (y + end.y) / 2 + (end.x - x) * bend * 0.6 + (Math.random() - 0.5) * 90,
          wait: Math.min(1, Math.abs(end.x - w / 2) / w) * 0.22 + Math.random() * 0.2,
          ink: from.r > 70 ? 2 : from.b > 45 ? 1 : 0,
          color: end.color,
          r: end.color === 0 ? 2 : 1.7,
        };
      });

      const tick = () => {
        const time = performance.now() - started;
        const p = Math.min(1, Math.max(0, (time - DOTS_START) / FLIGHT));
        if (time >= DOTS_START - 20) {
          g.clearRect(0, 0, w, h);
          // Dots leave in the colors of the logo and arrive in the colors of the page.
          for (const late of [false, true]) {
            for (const tint of [0, 1, 2]) {
              g.fillStyle = (late ? colors : inks)[tint]!;
              for (const d of dots) {
                if ((late ? d.color : d.ink) !== tint) continue;
                const k = Math.min(1, Math.max(0, (p - d.wait) / 0.58));
                if (k > 0.32 !== late) continue;
                const e = k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2;
                const i = 1 - e;
                const s = d.r * (1 + Math.sin(e * Math.PI) * 0.7);
                g.fillRect(i * i * d.x + 2 * i * e * d.cx + e * e * d.tx, i * i * d.y + 2 * i * e * d.cy + e * e * d.ty, s, s);
              }
            }
          }
        }
        if (time < END) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    }

    const onInput = (e: Event) => {
      if (e instanceof KeyboardEvent && (e.repeat || ["Shift", "Control", "Alt", "Meta"].includes(e.key))) return;
      if (e instanceof WheelEvent) {
        // One trackpad push sends a long stream of events. Only a fresh push counts as new input.
        const fresh = e.timeStamp - lastWheel > 220;
        lastWheel = e.timeStamp;
        if (started && !fresh) return;
      }
      // A tap sends pointerdown and touchstart together. Comparing the events' own
      // times treats them as one, even when a slow phone handles them far apart.
      if (!started) {
        firstInput = e.timeStamp;
        start();
      } else if (e.timeStamp - firstInput > 150) finish();
    };
    const types = ["wheel", "touchstart", "pointerdown", "keydown"] as const;
    types.forEach((t) => window.addEventListener(t, onInput, { passive: true }));
    window.addEventListener("resize", onResize);
    function stopListening() {
      types.forEach((t) => window.removeEventListener(t, onInput));
      window.removeEventListener("resize", onResize);
    }
    return () => {
      stopListening();
      cancelAnimationFrame(frame);
      timers.forEach(clearTimeout);
      // Going Back during the opening must hand the next page its scrolling at once.
      leaving = window.setTimeout(() => root.classList.remove("opening", "opening-run", "opening-land"));
    };
  }, []);

  const corners = ["top-6 left-6 sm:top-9 sm:left-10", "top-6 right-6 text-right sm:top-9 sm:right-10", "bottom-6 left-6 sm:bottom-9 sm:left-10", "right-6 bottom-6 text-right sm:right-10 sm:bottom-9"];
  return (
    <div className="opening-screen fixed inset-0 z-50 touch-none font-sans text-navy select-none" aria-hidden="true">
      <div className="opening-blue absolute inset-0 bg-columbia" />
      {labels.map((text, i) => (
        <span key={i} className={`opening-label absolute max-w-[42vw] text-[0.8125rem] font-medium sm:text-[0.9375rem] ${corners[i]}`}>
          {text}
        </span>
      ))}
      <span className="absolute inset-0 flex items-center justify-center">
        {/* eslint-disable-next-line @next/next/no-img-element -- the dots are read from this exact file */}
        <img ref={mark} src={logo.src} width={logo.width} height={logo.height} alt="" className="opening-mark h-44 w-auto sm:h-[min(15rem,34svh)]" />
      </span>
      <span className="opening-label absolute inset-x-0 bottom-6 mx-auto w-max max-sm:bottom-20 sm:bottom-9">
        <svg width="14" height="26" viewBox="0 0 14 26" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M7 0v24M1.5 18.5 7 24l5.5-5.5" />
        </svg>
      </span>
      <canvas ref={canvas} className="opening-canvas absolute inset-0 size-full" />
    </div>
  );
}
