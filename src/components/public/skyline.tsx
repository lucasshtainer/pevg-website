"use client"; // Sends the drawing once, as markup. As a server component it would be sent twice.
import type { CSSProperties } from "react";
import { SkylineLife } from "./skyline-life";

// An original drawing made entirely from code: far towers, brick rooftops with
// water tanks, and a made-up neoclassical campus. It is generated once from a
// fixed seed, so it is identical on the server and in every browser.
//
// It is stacked in layers (sky, far, middle, front, life) so they can drift apart
// a little. Colors come from the --paper, --far, --near, --edge and --lit variables
// in globals.css: day in the hero, night in the magnifying glass and the footer.

export const VIEW = { w: 1600, h: 540 };
const GROUND = 440;
const FAR_BASE = 436;

function random(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const n = (v: number) => String(Math.round(v * 10) / 10);
const box = (x: number, y: number, w: number, h: number) => `M${n(x)} ${n(y)}h${n(w)}v${n(h)}h${n(-w)}z`;
const seg = (x1: number, y1: number, x2: number, y2: number) => `M${n(x1)} ${n(y1)}L${n(x2)} ${n(y2)}`;

/** Parallel shading lines, the way an engraver darkens a wall. */
function hatch(x: number, y: number, w: number, h: number, gap: number, across = false) {
  let d = "";
  if (across) for (let i = gap; i < h; i += gap) d += `M${n(x)} ${n(y + i)}h${n(w)}`;
  else for (let i = gap; i < w; i += gap) d += `M${n(x + i)} ${n(y)}v${n(h)}`;
  return d;
}

/** A few loose bricks, enough to read as a wall. */
function brick(x: number, y: number, w: number, h: number, seed: number) {
  const r = random(Math.round(seed * 3));
  let d = "";
  for (let i = 0; i < (w * h) / 260; i++) d += `M${n(x + r() * (w - 5))} ${n(y + Math.floor((r() * h) / 3) * 3)}h${n(2.5 + r() * 3)}`;
  return d;
}

type Piece = { x: number; w: number; body: string; detail: string; tone: "far" | "near" | "campus"; lights?: string };

function farTowers(): Piece[] {
  const r = random(116);
  const pieces: Piece[] = [];
  for (let x = -60; x < VIEW.w + 60; ) {
    const w = 22 + r() * 34;
    // Two clusters of taller towers, like downtown and midtown seen from uptown.
    const lift = 120 * Math.exp(-(((x - 330) / 170) ** 2)) + 150 * Math.exp(-(((x - 1240) / 210) ** 2));
    const h = 60 + r() * 70 + lift * (0.55 + r() * 0.6) + FAR_BASE - 350;
    const top = FAR_BASE - h;
    const kind = r();
    let body = box(x, top, w, h);
    let detail = hatch(x + w * 0.62, top, w * 0.38, h, 3);
    if (kind > 0.72) {
      // Setbacks and a spire.
      const a = w * 0.62;
      const b = w * 0.3;
      const cx = x + w / 2;
      body = box(x, top + 40, w, h - 40) + box(cx - a / 2, top + 14, a, 26) + box(cx - b / 2, top, b, 14);
      detail = hatch(x + w * 0.62, top + 40, w * 0.38, h - 40, 3) + hatch(cx, top + 14, a / 2, 26, 3) + seg(cx, top, cx, top - 34 * r() - 12);
    } else if (kind > 0.55) {
      detail += box(x + w * 0.25, top - 7, w * 0.4, 7);
    } else if (kind > 0.45) {
      const cx = x + w / 2;
      body = `M${n(x)} ${n(top + 16)}L${n(cx)} ${n(top)}L${n(x + w)} ${n(top + 16)}V${FAR_BASE}H${n(x)}z`;
      detail = hatch(x + w * 0.62, top + 14, w * 0.38, h - 14, 3);
    } else {
      detail += hatch(x, top + 8, w * 0.6, h - 8, 7, true);
    }
    let lights = "";
    const glow = random(Math.round(x * 7) + 3);
    for (let y = top + (kind > 0.72 ? 46 : 19); y < FAR_BASE - 60; y += 7) {
      for (let wx = x + 3; wx < x + w * 0.58; wx += 5.2) if (glow() > 0.68) lights += box(wx, y, 2.6, 3.2);
    }
    pieces.push({ x, w, body, detail, tone: "far", lights });
    x += w * (0.75 + r() * 0.5);
  }
  return pieces;
}

function waterTank(x: number, y: number, s: number) {
  const w = 17 * s;
  const h = 17 * s;
  const leg = 11 * s;
  const top = y - leg - h;
  return {
    body: box(x, top, w, h) + `M${n(x - 2)} ${n(top)}L${n(x + w / 2)} ${n(top - 9 * s)}L${n(x + w + 2)} ${n(top)}z`,
    detail:
      hatch(x + w * 0.5, top, w * 0.5, h, 2.6) +
      seg(x + 2, top + h, x, y) +
      seg(x + w - 2, top + h, x + w, y) +
      seg(x + 1, top + h + leg * 0.8, x + w - 2, top + h + 1) +
      `M${n(x)} ${n(top + h * 0.35)}h${n(w)}M${n(x)} ${n(top + h * 0.7)}h${n(w)}`,
  };
}

function rooftops(from: number, to: number, seed: number): Piece[] {
  const r = random(seed);
  const pieces: Piece[] = [];
  for (let x = from; x < to - 30; ) {
    const w = Math.min(62 + r() * 58, to - x);
    const h = 118 + r() * 96;
    const top = GROUND - h;
    const side = w * 0.2;
    const face = w - side;
    let body = box(x, top, w, h);
    let detail =
      seg(x + face, top, x + face, GROUND) +
      hatch(x + face, top + 8, side, h - 8, 3.4) +
      hatch(x + w * 0.9, top + 8, w * 0.1, h - 8, 5, true) +
      brick(x + 2, top + 12, face - 4, h - 16, seed + x) +
      box(x - 3, top - 4, w + 6, 5) +
      seg(x, top + 7, x + w, top + 7);
    let lights = "";
    const glow = random(Math.round(x * 5) + seed);
    const cols = Math.max(3, Math.floor(face / 15));
    const gapX = face / cols;
    const arched = r() > 0.6;
    for (let row = 0, y = top + 17; y < GROUND - 26; y += 21, row++) {
      for (let c = 0; c < cols; c++) {
        const wx = x + gapX * c + gapX / 2 - 3.4;
        if (!(arched && row === 0) && glow() > 0.72) lights += box(wx, y, 6.8, 11);
        detail +=
          arched && row === 0
            ? `M${n(wx)} ${n(y + 11)}v-7a3.4 3.4 0 0 1 6.8 0v7z`
            : `${box(wx, y, 6.8, 11)}M${n(wx)} ${n(y + 5.5)}h6.8`;
      }
      if (row % 3 === 2) detail += seg(x, y + 15.5, x + face, y + 15.5);
    }
    if (r() > 0.42) {
      const tank = waterTank(x + 8 + r() * (w * 0.4), top - 4, 0.95 + r() * 0.35);
      body += tank.body;
      detail += tank.detail;
    } else if (r() > 0.4) {
      const bw = 15 + r() * 12;
      const bx = x + w * 0.45;
      body += box(bx, top - 18, bw, 14);
      detail += hatch(bx + bw * 0.5, top - 18, bw * 0.5, 14, 3) + seg(bx + 4, top - 18, bx + 4, top - 34);
    }
    pieces.push({ x, w, body, detail, tone: "near", lights });
    x += w;
  }
  return pieces;
}

function columns(x: number, y: number, w: number, h: number, count: number, thick: number) {
  let d = "";
  for (let i = 0; i < count; i++) {
    const cx = x + (w * (i + 0.5)) / count;
    const t = thick / 2;
    d +=
      `M${n(cx - t)} ${n(y + 5)}L${n(cx - t - 0.8)} ${n(y + h - 4)}M${n(cx + t)} ${n(y + 5)}L${n(cx + t + 0.8)} ${n(y + h - 4)}` +
      box(cx - t - 2, y, thick + 4, 4.5) +
      box(cx - t - 2, y + h - 4, thick + 4, 4) +
      hatch(cx, y + 5, t, h - 9, 1.9);
  }
  return d;
}

/** A long hall with a pitched roof and a colonnade. */
function hall(x: number, w: number): Piece {
  const top = 318;
  const base = GROUND - 12;
  let detail =
    box(x - 5, top, w + 10, 7) +
    seg(x, top + 16, x + w, top + 16) +
    seg(x, base, x + w, base) +
    seg(x - 5, base + 6, x + w + 5, base + 6) +
    columns(x + 5, top + 18, w - 10, base - top - 18, Math.round(w / 25), 7.5);
  for (let i = 0; i < 9; i++) detail += seg(x + 9 + i * 1.7, top - i * 3.1, x + w - 9 - i * 1.7, top - i * 3.1);
  const bays = Math.round(w / 25);
  for (let i = 1; i < bays; i++) {
    const cx = x + 5 + ((w - 10) * i) / bays;
    detail += `M${n(cx - 4)} ${n(base - 6)}V${n(top + 42)}a4 4 0 0 1 8 0V${n(base - 6)}z` + hatch(cx - 4, top + 44, 8, base - top - 50, 2.7);
  }
  return {
    x,
    w,
    tone: "campus",
    body: `M${n(x - 5)} ${n(top)}L${n(x + 11)} ${n(top - 28)}H${n(x + w - 11)}L${n(x + w + 5)} ${n(top)}V${GROUND}H${n(x - 5)}z`,
    detail,
  };
}

/** The domed library in the middle. Not any real building. */
function library(cx: number): Piece {
  const steps = 7;
  const wide = 340;
  const wall = 292;
  const base = GROUND - 34;
  const left = cx - wide / 2;
  const porch = 196;
  const pl = cx - porch / 2;
  const drumW = 172;
  const drumTop = 214;
  const domeTop = 128;

  let detail = "";
  let lights = "";
  // Wings: cornice, string courses, tall arched windows, shaded right wall.
  detail += box(left - 5, wall, wide + 10, 7) + seg(left, wall + 15, left + wide, wall + 15);
  for (const wx of [left + 16, left + 44, cx + porch / 2 + 13, cx + porch / 2 + 41]) {
    detail += `M${n(wx)} ${n(base - 8)}v-58a8 8 0 0 1 16 0v58z` + hatch(wx, base - 66, 16, 58, 3) + seg(wx - 3, base - 8, wx + 19, base - 8);
    lights += `M${n(wx)} ${n(base - 8)}v-58a8 8 0 0 1 16 0v58z`;
  }
  // Courses of cut stone on the wings.
  for (let y = wall + 24, row = 0; y < base - 4; y += 9, row++) {
    for (const from of [left, left + 32, left + 60, cx + porch / 2 + 2, cx + porch / 2 + 29, cx + porch / 2 + 57]) detail += `M${n(from + (row % 2) * 4 + 1)} ${n(y)}h6`;
  }
  detail += hatch(left + wide - 9, wall + 15, 9, base - wall - 15, 2.4);

  // Drum with small windows.
  const dl = cx - drumW / 2;
  detail += box(dl - 5, drumTop, drumW + 10, 6) + box(dl - 3, wall - 6, drumW + 6, 6);
  for (let i = 0; i < 11; i++) {
    const wx = dl + 6 + i * ((drumW - 12 - 8) / 10);
    detail += `M${n(wx)} ${n(wall - 14)}v-38a4 4 0 0 1 8 0v38z`;
    if (i < 8) lights += `M${n(wx)} ${n(wall - 14)}v-38a4 4 0 0 1 8 0v38z`;
  }
  detail += hatch(cx + drumW * 0.22, drumTop + 6, drumW * 0.28, wall - drumTop - 12, 3);

  // Dome: ribs curve to the top, with rings and closer lines on the shaded side.
  const rx = drumW / 2 - 4;
  const ry = drumTop - domeTop;
  for (let i = -8; i <= 8; i++) {
    const k = Math.sin((i / 9) * (Math.PI / 2));
    detail += `M${n(cx + rx * k)} ${n(drumTop)}Q${n(cx + rx * k * 0.98)} ${n(drumTop - ry * 0.72)} ${n(cx + rx * k * 0.14)} ${n(domeTop + 1)}`;
  }
  // Rings follow the round of the dome. Short ones between them build up the shade.
  for (let i = 1; i < 26; i++) {
    const a = (i / 26) * (Math.PI / 2);
    const y = drumTop - ry * Math.sin(a) * 0.985;
    const half = rx * Math.cos(a) * 0.985;
    const full = i % 5 === 0;
    const from = full ? -Math.PI / 2 : 0.42 + ((i * 7) % 5) * 0.09;
    const to = Math.PI / 2;
    for (let k = 0, t = from; k <= 10; k++, t = from + ((to - from) * k) / 10) {
      detail += `${k ? "L" : "M"}${n(cx + half * Math.sin(t))} ${n(y - half * 0.1 * Math.cos(t))}`;
    }
  }
  // Lantern.
  detail += box(cx - 9, domeTop - 16, 18, 16) + hatch(cx - 9, domeTop - 16, 18, 16, 4) + seg(cx, domeTop - 24, cx, domeTop - 62);

  // Porch: pediment, frieze and eight columns.
  detail +=
    `M${n(pl - 7)} ${n(wall)}L${n(cx)} ${n(wall - 38)}L${n(cx + porch / 2 + 7)} ${n(wall)}z` +
    `M${n(pl + 14)} ${n(wall - 4)}L${n(cx)} ${n(wall - 30)}L${n(cx + porch / 2 - 14)} ${n(wall - 4)}z` +
    box(pl - 4, wall, porch + 8, 16) +
    hatch(pl, wall + 5, porch, 6, 5) +
    `M${n(cx - 7)} ${n(wall - 13)}a7 7 0 1 0 14 0a7 7 0 1 0 -14 0` +
    columns(pl + 2, wall + 17, porch - 4, base - wall - 17, 8, 10);
  for (let i = 0; i < 7; i++) {
    const gx = pl + 2 + ((porch - 4) * (i + 1)) / 8;
    detail += hatch(gx - 5, wall + 22, 10, base - wall - 26, 2.5);
  }
  // Steps.
  let stairs = "";
  for (let i = 0; i <= steps; i++) {
    const half = porch / 2 + 10 + i * 9;
    const y = base + (i * 34) / steps;
    detail += seg(cx - half, y, cx + half, y);
    stairs = `M${n(cx - porch / 2 - 10)} ${n(base)}H${n(cx + porch / 2 + 10)}L${n(cx + half)} ${GROUND}H${n(cx - half)}z`;
  }
  const body =
    `M${n(cx - rx)} ${n(drumTop)}C${n(cx - rx)} ${n(drumTop - ry * 0.75)} ${n(cx - rx * 0.5)} ${n(domeTop)} ${n(cx)} ${n(domeTop)}S${n(cx + rx)} ${n(drumTop - ry * 0.75)} ${n(cx + rx)} ${n(drumTop)}z` +
    `M${n(cx - 11)} ${n(domeTop - 16)}Q${n(cx)} ${n(domeTop - 32)} ${n(cx + 11)} ${n(domeTop - 16)}z` +
    box(dl, drumTop, drumW, wall - drumTop) +
    box(left, wall, wide, GROUND - wall) +
    `M${n(pl - 7)} ${n(wall)}L${n(cx)} ${n(wall - 38)}L${n(cx + porch / 2 + 7)} ${n(wall)}V${n(base)}H${n(pl - 7)}z` +
    stairs;
  return { x: left, w: wide, body, detail, tone: "campus", lights };
}

/** A tree: a lumpy crown filled with short curls, denser away from the light. */
function tree(x: number, base: number, s: number, seed: number) {
  const r = random(seed);
  const rx = 25 * s;
  const ry = 29 * s;
  const cy = base - 20 * s - ry;
  const lobes = 11;
  let body = "";
  for (let i = 0; i <= lobes; i++) {
    const a = (i / lobes) * Math.PI * 2;
    const k = 0.92 + 0.14 * Math.sin(i * 2.3 + seed);
    const px = x + Math.cos(a) * rx * (i === lobes ? 0.92 + 0.14 * Math.sin(seed) : k);
    const py = cy + Math.sin(a) * ry * (i === lobes ? 0.92 + 0.14 * Math.sin(seed) : k);
    body += i === 0 ? `M${n(px)} ${n(py)}` : `A${n(8.5 * s)} ${n(8.5 * s)} 0 0 1 ${n(px)} ${n(py)}`;
  }
  let detail = `M${n(x - 2 * s)} ${n(base)}L${n(x - 1.2 * s)} ${n(cy + ry * 0.8)}M${n(x + 2.4 * s)} ${n(base)}L${n(x + 1.2 * s)} ${n(cy + ry * 0.8)}`;
  for (let i = 0; i < 46; i++) {
    const a = r() * Math.PI * 2;
    const d = Math.sqrt(r()) * 0.86;
    const ux = Math.cos(a) * d;
    const uy = Math.sin(a) * d;
    if (ux + uy < -0.35 && r() > 0.25) continue;
    const w = (2.6 + r() * 2.6) * s;
    detail += `M${n(x + ux * rx - w)} ${n(cy + uy * ry)}q${n(w)} ${n(-w * 0.9)} ${n(w * 2)} 0`;
  }
  return { x: x - rx, body: `${body}z`, detail };
}

/** Clouds the way banknote engravers cut them: ruled lines with ragged ends. */
function cloud(cx: number, cy: number, s: number, seed: number) {
  const r = random(seed);
  const lobes = Array.from({ length: 5 }, (_, i) => ({ x: (i - 2) * 34 + r() * 14, y: r() * 8 - (i % 4 ? 12 : 0), rx: 34 + r() * 14, ry: 15 + r() * 12 }));
  let d = "";
  for (let y = -38; y < 18; y += 3.6) {
    const edges = lobes.flatMap((l) => {
      const k = 1 - ((y - l.y) / l.ry) ** 2;
      return k > 0 ? [l.x - l.rx * Math.sqrt(k), l.x + l.rx * Math.sqrt(k)] : [];
    });
    if (!edges.length) continue;
    const a = Math.min(...edges) + r() * 9;
    const b = Math.max(...edges) - r() * 9;
    // Lit from the left: lines get shorter toward the top.
    const start = a + (b - a) * Math.max(0, (-y / 38) * 0.5) * r();
    const gap = start + (b - start) * (0.3 + r() * 0.4);
    d += `M${n(cx + start * s)} ${n(cy + y * s)}H${n(cx + (gap - 3) * s)}M${n(cx + (gap + 5 + r() * 9) * s)} ${n(cy + y * s)}H${n(cx + b * s)}`;
  }
  for (let i = 0; i < 4; i++) d += `M${n(cx + (r() * 180 - 150) * s)} ${n(cy + (20 + i * 4) * s)}h${n((40 + r() * 110) * s)}`;
  return d;
}
const clouds = [
  [120, 92, 1, 4],
  [560, 62, 0.8, 15],
  [1000, 118, 0.72, 21],
  [1420, 70, 1.1, 33],
].map(([x, y, s, seed]) => cloud(x!, y!, s!, seed!)).join("");

const stars = (() => {
  const r = random(40);
  let d = "";
  for (let i = 0; i < 90; i++) d += box(r() * VIEW.w, r() * 230, 1.6, 1.6);
  return d;
})();

const far = farTowers();
const near = [...rooftops(-60, 372, 7), ...rooftops(1232, 1660, 23)];
const halls = [hall(392, 216), hall(992, 222)];
const dome = library(800);
const middle = [...near, ...halls, dome];
const trees = [
  [40, 462, 1.25],
  [128, 456, 1],
  [214, 468, 1.35],
  [318, 458, 1.05],
  [392, 470, 1.2],
  [560, 456, 0.9],
  [612, 462, 0.75],
  [992, 460, 0.8],
  [1046, 456, 0.92],
  [1212, 470, 1.25],
  [1296, 458, 1.05],
  [1392, 468, 1.3],
  [1484, 457, 1],
  [1566, 466, 1.25],
].map(([x, y, s], i) => ({ ...tree(x!, y!, s!, i * 13 + 5), at: x!, base: y!, s: s! }));

/** Shade on the grass, falling away from the light. */
const shade = trees
  .map(({ at, base, s }) => [0, 1, 2, 3, 4].map((i) => `M${n(at - 6 * s + i * 5 * s)} ${n(base + i * 2.4)}h${n((38 - Math.abs(i - 1.5) * 8) * s)}`).join(""))
  .join("");

const lawn = (() => {
  const r = random(9);
  let d = "";
  for (let i = 0; i < 230; i++) {
    const x = r() * VIEW.w;
    const y = GROUND + 12 + r() * (VIEW.h - GROUND - 14);
    const half = 34 + (y - GROUND) * 1.9; // keep the walk clear
    if (Math.abs(x - 800) < half + 10 || Math.abs(y - 489) < 9) continue;
    d += `M${n(x)} ${n(y)}h${n(4 + r() * 16)}`;
  }
  return d;
})();
const walk =
  `M766 ${GROUND + 4}L610 ${VIEW.h}M834 ${GROUND + 4}L990 ${VIEW.h}` +
  [456, 470, 486, 505, 526].map((y) => `M${n(800 - 34 - (y - GROUND) * 1.52)} ${y}H${n(800 + 34 + (y - GROUND) * 1.52)}`).join("");
const cross = `M0 481H${n(800 - 34 - 41 * 1.52)}M0 497H${n(800 - 34 - 57 * 1.52)}M${n(800 + 34 + 41 * 1.52)} 481H1600M${n(800 + 34 + 57 * 1.52)} 497H1600`;
const lamp = (x: number, y: number) => `M${x} ${y}v-36M${x - 3} ${y}h6M${x - 3.5} ${y - 36}h7l-1.5 -9h-4z`;
const lamps = [690, 910, 260, 1340, 470, 1130].map((x, i) => lamp(x, i < 2 ? 476 : 480)).join("");

type Walker = { a: [number, number]; b: [number, number]; at: number; t: number; s: number; look: number };
const walkers: Walker[] = [
  { a: [-30, 494], b: [1630, 494], at: 0.27, t: 95, s: 1.1, look: 0 },
  { a: [-30, 494], b: [1630, 494], at: 0.63, t: 82, s: 1.05, look: 1 },
  { a: [1630, 488], b: [-30, 488], at: 0.2, t: 88, s: 1, look: 2 },
  { a: [1630, 488], b: [-30, 488], at: 0.66, t: 104, s: 1, look: 0 },
  { a: [742, 548], b: [790, 446], at: 0.45, t: 34, s: 1.15, look: 1 },
  { a: [812, 446], b: [872, 548], at: 0.55, t: 38, s: 1.15, look: 2 },
  { a: [-30, 520], b: [1630, 526], at: 0.4, t: 76, s: 1.35, look: 2 },
  { a: [1630, 531], b: [-30, 524], at: 0.27, t: 84, s: 1.35, look: 1 },
];

function Person({ a, b, at, t, s, look }: Walker) {
  const px = (v: number) => `${n(v)}px`;
  const style = {
    "--ax": px(a[0]),
    "--ay": px(a[1]),
    "--bx": px(b[0]),
    "--by": px(b[1]),
    "--x": px(a[0] + (b[0] - a[0]) * at),
    "--y": px(a[1] + (b[1] - a[1]) * at),
    "--t": `${t}s`,
    "--d": `${n(-t * at)}s`,
  } as CSSProperties;
  const coat = ["M-2.6 -9L-2 -17.5H2L2.6 -9z", "M-3.6 -6.5L-1.8 -17.5H1.8L3.6 -6.5z", "M-2.4 -9.5V-17.5H2.4V-9.5z"][look]!;
  return (
    <g className="walker" style={style}>
      <g transform={`scale(${b[0] < a[0] ? -s : s} ${s})`} stroke="var(--color-navy)" strokeWidth="1.2" strokeLinecap="round" fill="var(--color-navy)">
        <path className="leg" d="M0 -9L0 0" />
        <path className="leg" d="M0 -9L0 0" />
        <path d={coat} />
        <circle cx="0.3" cy="-20.6" r="2.2" />
        {look === 1 && <path d="M-2 -16h-2.6v5h2.4z" />}
        {look === 2 && <path d="M2.4 -15l3 3.4" fill="none" />}
      </g>
    </g>
  );
}

const LINE = "non-scaling-stroke";
const widths = { far: 1, near: 0.75, campus: 0.85 };

const heroDelay = (p: Piece) => (p.tone === "far" ? 0 : p.tone === "near" ? 250 : 500) + Math.max(0, p.x) * 0.35;

function Drawn({ pieces, delay = heroDelay }: { pieces: Piece[]; delay?: (p: Piece) => number }) {
  return pieces.map((p, i) => (
    <g key={i} className="rise" style={{ animationDelay: `${Math.round(delay(p))}ms` }}>
      <path d={p.body} fill="var(--paper)" stroke={p.tone === "far" ? "var(--far)" : p.tone === "campus" ? "var(--edge)" : "var(--near)"} strokeWidth={widths[p.tone] * 1.4} strokeLinejoin="round" vectorEffect={LINE} />
      {p.lights && <path d={p.lights} fill="var(--lit)" className={`lights lights-${i % 4} ${p.tone === "far" ? "lights-far" : ""}`} />}
      <path d={p.detail} fill="none" stroke={p.tone === "far" ? "var(--far)" : "var(--near)"} strokeWidth={widths[p.tone]} opacity={p.tone === "near" ? 0.7 : undefined} vectorEffect={LINE} />
    </g>
  ));
}

function Trees({ items = trees, delay = (t) => 700 + t.x * 0.35 }: { items?: typeof trees; delay?: (t: { x: number }) => number }) {
  return items.map((t, i) => (
    <g key={i} className="rise" style={{ animationDelay: `${Math.round(delay(t))}ms` }}>
      <path d={t.body} fill="var(--paper)" stroke="var(--near)" strokeWidth="1" vectorEffect={LINE} />
      <path d={t.detail} fill="none" stroke="var(--near)" strokeWidth="0.75" opacity="0.8" vectorEffect={LINE} />
    </g>
  ));
}

const sheet = { viewBox: `0 0 ${VIEW.w} ${VIEW.h}`, preserveAspectRatio: "xMidYMax slice" };

export function Skyline({ className = "" }: { className?: string }) {
  return (
    <div
      id="skyline"
      className={`skyline relative overflow-hidden ${className}`}
      role="img"
      aria-label="Line drawing of students walking across a campus with a domed library, in front of Manhattan rooftops and towers"
    >
      {/* Each layer is its own picture, so moving one never redraws the others. */}
      <svg {...sheet} className="layer" data-depth="1.5">
        <g id="sk-sky" className="sweep">
          <path d={clouds} fill="none" stroke="var(--far)" strokeWidth="0.9" vectorEffect={LINE} />
        </g>
      </svg>
      <svg {...sheet} className="layer" data-depth="3">
        <g id="sk-far"><Drawn pieces={far} /></g>
      </svg>
      <svg {...sheet} className="layer" data-depth="7">
        <g id="sk-middle"><Drawn pieces={middle} /></g>
      </svg>
      <svg {...sheet} className="layer" data-depth="13">
        <g id="sk-front">
          <path d={`M-60 ${GROUND}H1660V560H-60z`} fill="var(--paper)" />
          <path className="sweep" d={`M-60 ${GROUND}H1660${cross}`} fill="none" stroke="var(--near)" strokeWidth="1" vectorEffect={LINE} />
          <path className="sweep" d={walk + lawn + shade} fill="none" stroke="var(--far)" strokeWidth="1.1" vectorEffect={LINE} />
          <Trees />
          <path d={lamps} fill="var(--paper)" stroke="var(--near)" strokeWidth="1" vectorEffect={LINE} />
        </g>
      </svg>
      <svg {...sheet} className="layer is-life" data-depth="13">
        <g className="flock">
          {[[0, 0], [15, 7], [29, 3], [-14, 9], [44, 13]].map(([x, y], i) => (
            <path key={i} className="bird" d={`M${x! - 5} ${y! - 2}q3 -2.4 5 2q2 -4.4 5 -2`} fill="none" stroke="var(--near)" strokeWidth="1.2" strokeLinecap="round" vectorEffect={LINE} style={{ animationDelay: `${i * -0.37}s` }} />
          ))}
        </g>
        {walkers.map((w, i) => (
          <Person key={i} {...w} />
        ))}
      </svg>
      <svg {...sheet} className="layer is-life" data-depth="7">
        <g transform="translate(800 67)">
          <g className="flag">
            <path d="M0 0C7 -3 12 3 19 0S28 -1 31 0V15C26 17 22 13 17 15S6 18 0 15z" fill="var(--color-columbia)" stroke="var(--edge)" strokeWidth="1" vectorEffect={LINE} />
          </g>
        </g>
      </svg>
      <SkylineLife stars={stars} />
    </div>
  );
}

// ---------- The same city, elsewhere on the site ----------

const pick = (from: number, to: number, list: Piece[]) => list.filter((p) => p.x >= from && p.x + p.w <= to);
const grove = (...at: number[]) => trees.filter((t) => at.includes(t.at));
const views = {
  library: { box: [560, 60, 480, 381], pieces: [dome], trees: grove(612, 992), people: [] },
  rooftops: { box: [1226, 180, 440, 261], pieces: near.filter((p) => p.x > 1200), trees: grove(1296, 1484), people: [] },
  hall: { box: [956, 262, 300, 179], pieces: [halls[1]!], trees: grove(992, 1212), people: [2] },
  downtown: { box: [150, 100, 400, 340], pieces: pick(150, 545, far), trees: [], people: [] },
  midtown: { box: [1010, 40, 470, 400], pieces: pick(1010, 1480, far), trees: [], people: [] },
  walk: { box: [380, 262, 300, 179], pieces: [halls[0]!], trees: grove(392, 612), people: [0, 3] },
};
export type View = keyof typeof views;

/** A detail of the drawing for the blue band at the top of inner pages. */
export function Vignette({ view, className = "" }: { view: View; className?: string }) {
  const v = views[view];
  const [x, y, w, h] = v.box;
  return (
    <svg viewBox={`${x} ${y} ${w} ${h}`} preserveAspectRatio="xMaxYMax meet" className={`skyline is-blue-paper overflow-visible ${className}`} aria-hidden="true">
      <Drawn pieces={v.pieces.map((p) => (p.tone === "far" ? { ...p, tone: "near" } : p))} delay={(p) => 80 + Math.max(0, p.x - x!) * 0.8} />
      {v.trees.map((t, i) => (
        <g key={i} transform={`translate(0 ${y! + h! - t.base})`}><Trees items={[t]} delay={() => 420} /></g>
      ))}
      {v.people.map((i) => (
        <g key={i} transform={`translate(${x! + w! * (0.3 + 0.22 * i)} ${y! + h! - 0.5})`} stroke="var(--color-navy)" strokeWidth="1.2" strokeLinecap="round" fill="var(--color-navy)">
          <path d="M0 -9L-2.5 0M0 -9L3 0" />
          <path d="M-2.6 -9L-2 -17.5H2L2.6 -9z" />
          <circle cx="0.3" cy="-20.6" r="2.2" />
        </g>
      ))}
      <path d={`M${x! - 4000} ${y! + h!}H${x! + w! + 4000}`} stroke="var(--edge)" strokeWidth="1.2" vectorEffect={LINE} />
    </svg>
  );
}

const nightTowers = far.map((p) => p.body).join("");
const nightNear = near.map((p) => p.body).join("");
const lightsOf = (list: Piece[], k: number) => list.filter((_, i) => i % 3 === k).map((p) => p.lights ?? "").join("");

/** The same city after dark, along the bottom of every page. */
export function NightCity({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 170 1600 270" preserveAspectRatio="xMidYMax slice" className={`skyline is-night overflow-visible ${className}`} aria-hidden="true">
      <path d="M0 300H1600V440H0z" fill="var(--paper)" />
      <path d={nightTowers} fill="var(--paper)" stroke="var(--near)" strokeWidth="1" vectorEffect={LINE} />
      {[0, 1, 2].map((k) => <path key={k} d={lightsOf(far, k)} fill="var(--lit)" className={`lights lights-${k}`} />)}
      <path d={nightNear} fill="var(--paper)" stroke="var(--near)" strokeWidth="1.2" vectorEffect={LINE} />
      {[0, 1, 2].map((k) => <path key={k} d={lightsOf(near, k)} fill="var(--lit)" className={`lights lights-${k + 1}`} />)}
    </svg>
  );
}
