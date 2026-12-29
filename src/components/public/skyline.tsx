"use client"; // Sends the drawing once, as markup. As a server component it would be sent twice.
import { type CSSProperties, useState } from "react";
import { SkylineLife } from "./skyline-life";

// An original drawing made entirely from code: far towers, brick rooftops with
// water tanks, and a made-up neoclassical campus. It is generated once from a
// fixed seed, so it is identical on the server and in every browser.
//
// It is stacked in layers (sky, far, skyscrapers, middle, front, life) so they can drift apart
// a little. Colors come from the --paper, --far, --tower, --near, --edge and --lit variables
// in globals.css: day in the hero, night in the footer.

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

/** Where a building has windows: from x, y to x, y, then the step across and down, then the size of one. */
type Grid = [number, number, number, number, number, number, number, number];
type Piece = { x: number; w: number; body: string; detail: string; tone: "far" | "tower" | "near" | "campus"; lights?: string; grids?: Grid[]; /** Windows that are not plain boxes. */ arches?: string };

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
    const grids: Grid[] = [[x + 3, top + (kind > 0.72 ? 46 : 19), x + w - 4.5, FAR_BASE - 12, 5.2, 7, 2.6, 3.2]];
    if (kind > 0.72) grids.push([x + w * 0.19 + 3, top + 19, x + w * 0.81 - 4, top + 36, 5.2, 7, 2.6, 3.2]);
    pieces.push({ x, w, body, detail, tone: "far", lights, grids });
    x += w * (0.75 + r() * 0.5);
  }
  return pieces;
}

/** Tall, recognizable shapes that stand clear of the rooftops. Loosely Manhattan, not exact buildings. */
function skyscrapers(): Piece[] {
  const base = FAR_BASE;
  /** A plain shaft: outline, shaded right side, and rows of floors on the lit side. */
  const shaft = (cx: number, w: number, top: number, bottom: number) => ({
    grids: (w < 14 ? [] : [[cx - w / 2 + 3, top + 5, cx + w / 2 - 4, bottom - 6, 5.6, 8, 3, 4]]) as Grid[],
    body: box(cx - w / 2, top, w, bottom - top),
    detail: hatch(cx + w * 0.16, top, w * 0.34, bottom - top, 2.8) + hatch(cx - w / 2, top, w * 0.66, bottom - top, 5.5, true) + seg(cx + w * 0.16, top, cx + w * 0.16, bottom),
  });
  const join = (parts: { body: string; detail: string; grids?: Grid[] }[], cx: number, w: number, extra = "", grids: Grid[] = []): Piece => ({
    x: cx - w / 2,
    w,
    tone: "tower",
    body: parts.map((p) => p.body).join(""),
    detail: parts.map((p) => p.detail).join("") + extra,
    grids: [...parts.flatMap((p) => p.grids ?? []), ...grids],
  });

  /** Setbacks that step up to a mast. */
  const stepped = (cx: number, w: number, top: number) =>
    join(
      [shaft(cx, w, top + 128, base), shaft(cx, w * 0.78, top + 62, top + 128), shaft(cx, w * 0.56, top + 26, top + 62), shaft(cx, w * 0.3, top + 8, top + 26), shaft(cx, w * 0.14, top - 8, top + 8)],
      cx,
      w,
      seg(cx, top - 8, cx, top - 52) + seg(cx - 2, top - 20, cx + 2, top - 20) + seg(cx - w * 0.12, top + 62, cx - w * 0.12, base),
    );

  /** A crown of stacked arches and a needle. */
  const crowned = (cx: number, w: number, top: number) => {
    const half = w * 0.36;
    const foot = top + 70;
    let arches = "";
    for (let i = 0; i < 5; i++) {
      const h = half * (1 - i * 0.17);
      const y = foot - i * 11;
      arches += `M${n(cx - h)} ${n(y)}Q${n(cx - h * 0.9)} ${n(y - 26 + i * 2)} ${n(cx)} ${n(y - 34 + i * 2)}Q${n(cx + h * 0.9)} ${n(y - 26 + i * 2)} ${n(cx + h)} ${n(y)}`;
      for (let k = -1; k <= 1; k++) arches += `M${n(cx + k * h * 0.5 - 2)} ${n(y - 8)}l2 -5l2 5z`;
    }
    const crown = { body: `M${n(cx - half)} ${n(foot)}Q${n(cx - half * 0.7)} ${n(top + 20)} ${n(cx)} ${n(top - 12)}Q${n(cx + half * 0.7)} ${n(top + 20)} ${n(cx + half)} ${n(foot)}z`, detail: arches };
    const glow: Grid[] = [0, 1, 2, 3].map((i) => [cx - 14 + i * 3.4, foot - 11 - i * 13, cx + 12 - i * 3.4, foot - 10 - i * 13, 5.6, 8, 3, 5]);
    return join([shaft(cx, w, top + 160, base), shaft(cx, half * 2, foot, top + 160), crown], cx, w, seg(cx, top - 12, cx, top - 66), glow);
  };

  /** A glass tower whose corners fold into long triangles. */
  const folded = (cx: number, w: number, top: number) => {
    const a = w / 2;
    const b = w * 0.33;
    let floors = "";
    for (let y = top + 7; y < base; y += 6) {
      const k = (y - top) / (base - top);
      floors += seg(cx - b * k, y, cx + b * k, y);
    }
    // The walls lean, so every floor is a little wider than the one above.
    const rows: Grid[] = [];
    for (let y = top + 7; y < base - 8; y += 8) {
      const half = b + ((a - b) * (y - top)) / (base - top) - 3;
      const count = Math.floor((half * 2) / 5.6);
      rows.push([cx - (count * 5.6 - 2.6) / 2, y, cx + (count * 5.6 - 2.6) / 2 - 2, y + 1, 5.6, 8, 3, 4]);
    }
    return join(
      [{ body: `M${n(cx - a)} ${base}L${n(cx - b)} ${n(top)}H${n(cx + b)}L${n(cx + a)} ${base}z`, detail: `M${n(cx - b)} ${base}L${n(cx)} ${n(top)}L${n(cx + b)} ${base}` + floors }],
      cx,
      w,
      hatch(cx + b, top + 90, a - b, base - top - 90, 2.6) + box(cx - b * 0.5, top - 5, b, 5) + seg(cx, top - 5, cx, top - 58) + seg(cx - 3, top - 24, cx + 3, top - 24),
      rows,
    );
  };

  /** A roof cut at an angle. */
  const slanted = (cx: number, w: number, top: number) => {
    const l = cx - w / 2;
    const main = shaft(cx, w, top + w * 0.7, base);
    // Under the slope, each row stops where the roof does.
    const rows: Grid[] = [];
    for (let y = top + 13; y < top + w * 0.7 + 4; y += 8) rows.push([l + 3, y, l + Math.min(w - 7, (y - top - 8) / 0.7), y + 1, 5.6, 8, 3, 4]);
    return join([{ grids: [...rows, ...main.grids.map(([x1, y1, ...rest]): Grid => [x1, y1 + 5, ...rest])], body: `M${n(l)} ${base}V${n(top)}L${n(l + w)} ${n(top + w * 0.7)}V${base}z`, detail: main.detail + hatch(l, top + 12, w * 0.2, w * 0.6, 4, true) }], cx, w);
  };

  /** Very tall and very thin, with a grid of square windows. */
  const slender = (cx: number, w: number, top: number) => {
    let grid = "";
    for (let y = top + 6; y < base - 8; y += 9.5) for (let i = 0; i < 3; i++) grid += box(cx - w / 2 + 2.6 + i * ((w - 3) / 3), y, (w - 9) / 3, 6);
    return join([{ body: box(cx - w / 2, top, w, base - top), detail: grid, grids: [[cx - w / 2 + 2.6, top + 6, cx + w / 2 - 4, base - 8, (w - 3) / 3, 9.5, (w - 9) / 3, 6]] }], cx, w);
  };

  return [
    slender(188, 24, 104),
    folded(292, 62, 118),
    slanted(392, 54, 176),
    stepped(486, 84, 84),
    slender(577, 23, 96),
    slanted(1022, 48, 168),
    crowned(1096, 70, 96),
    slender(1163, 25, 62),
    folded(1262, 70, 92),
    stepped(1400, 72, 142),
    slender(1492, 24, 122),
  ];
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
    pieces.push({ x, w, body, detail, tone: "near", lights, grids: [[x + gapX / 2 - 3.4, top + 17, x + w - 9, GROUND - 26, gapX, 21, 6.8, 11]] });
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
  let arches = "";
  for (let i = 1; i < bays; i++) {
    const cx = x + 5 + ((w - 10) * i) / bays;
    detail += `M${n(cx - 4)} ${n(base - 6)}V${n(top + 42)}a4 4 0 0 1 8 0V${n(base - 6)}z` + hatch(cx - 4, top + 44, 8, base - top - 50, 2.7);
    arches += `M${n(cx - 4)} ${n(base - 6)}V${n(top + 42)}a4 4 0 0 1 8 0V${n(base - 6)}z`;
  }
  return {
    x,
    w,
    tone: "campus",
    body: `M${n(x - 5)} ${n(top)}L${n(x + 11)} ${n(top - 28)}H${n(x + w - 11)}L${n(x + w + 5)} ${n(top)}V${GROUND}H${n(x - 5)}z`,
    detail,
    arches,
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
  let arches = "";
  // Wings: cornice, string courses, tall arched windows, shaded right wall.
  detail += box(left - 5, wall, wide + 10, 7) + seg(left, wall + 15, left + wide, wall + 15);
  for (const wx of [left + 16, left + 44, cx + porch / 2 + 13, cx + porch / 2 + 41]) {
    detail += `M${n(wx)} ${n(base - 8)}v-58a8 8 0 0 1 16 0v58z` + hatch(wx, base - 66, 16, 58, 3) + seg(wx - 3, base - 8, wx + 19, base - 8);
    lights += `M${n(wx)} ${n(base - 8)}v-58a8 8 0 0 1 16 0v58z`;
    arches += `M${n(wx)} ${n(base - 8)}v-58a8 8 0 0 1 16 0v58z`;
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
    arches += `M${n(wx)} ${n(wall - 14)}v-38a4 4 0 0 1 8 0v38z`;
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
    arches += box(gx - 4, wall + 26, 8, base - wall - 32);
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
  return { x: left, w: wide, body, detail, tone: "campus", lights, arches };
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

const far = farTowers();
const towers = skyscrapers();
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

/**
 * Alma Mater, the seated bronze on the library steps: arms open, a staff in one hand, a book in her lap.
 * Drawn around x 0 with her pedestal standing on y 0.
 */
function AlmaMater() {
  const bronze = "var(--color-columbia)";
  const fine = { fill: "none", stroke: "var(--near)", strokeWidth: 0.8, vectorEffect: LINE } as const;
  const solid = { stroke: "var(--edge)", strokeWidth: 1.2, strokeLinejoin: "round", strokeLinecap: "round", vectorEffect: LINE } as const;
  return (
    <g className="rise" style={{ animationDelay: "1000ms" }}>
      <g transform="translate(800 460) scale(0.7)">
        {/* Clear paper around her, so the columns behind do not run into the drawing. */}
        <path d="M-37 0V-46H-32V-80L-42 -108L-39 -132H-31L-28 -104L-13 -108L-10 -128H10L13 -108L28 -98L36 -114L44 -108L32 -80V-46H37V0z" fill="var(--paper)" stroke="var(--paper)" strokeWidth="7" strokeLinejoin="round" />
        {/* Pedestal */}
        <path d={box(-35, -7, 70, 7) + box(-30, -40, 60, 33) + box(-33, -45, 66, 5)} fill="var(--paper)" {...solid} />
        <path d={box(-20, -32, 40, 16) + hatch(21, -40, 9, 33, 2.6) + "M-14 -26.5h28M-14 -21.5h28"} {...fine} />
        {/* Throne */}
        <path d={`M-19 -45V-94Q0 -103 19 -94V-45z${box(-29, -73, 11, 28)}${box(18, -73, 11, 28)}`} fill="var(--paper)" {...solid} />
        <path d="M-26.5 -73q3 -8 3 -8q3 5 3 8zM20.5 -73q3 -8 3 -8q3 5 3 8z" fill={bronze} {...solid} />
        <path d={hatch(-29, -68, 11, 23, 3.6) + hatch(18, -68, 11, 23, 3.6)} {...fine} />
        {/* Staff, then the arms over it */}
        <path d="M-37 -130L-31 -72" fill="none" {...solid} strokeWidth="1.6" />
        <circle cx="-37.3" cy="-132" r="2.4" fill={bronze} {...solid} />
        <path d="M-14 -100L-26 -93L-31 -109Q-34 -113 -37.5 -110Q-39 -108 -37.5 -105L-29 -86Q-26 -83 -22 -85L-11 -94zM14 -100L27 -94L34 -109Q37 -113 40.5 -110.5Q42 -108 40.5 -105L30 -87Q27 -84 23 -86L11 -94z" fill={bronze} {...solid} />
        {/* Sleeves falling from the arms */}
        <path d="M-9 -106Q-19 -101 -27 -92Q-25 -82 -20 -78Q-15 -86 -9 -88zM9 -106Q19 -101 28 -93Q26 -82 21 -78Q15 -86 9 -88z" fill={bronze} {...solid} />
        {/* Robe */}
        <path d="M-10 -107Q0 -111 10 -107L10 -83Q19 -78 20 -68Q18 -57 21 -45H-21Q-18 -57 -20 -68Q-19 -78 -10 -83z" fill={bronze} {...solid} />
        <path d="M-7 -106Q-3 -95 6 -88M7 -106Q4 -96 -5 -89M-9 -86Q0 -82 9 -86M-13 -62Q-15 -54 -14 -46M-7 -62Q-8 -54 -7 -46M0 -62V-46M7 -62Q8 -54 7 -46M13 -62Q15 -54 14 -46" {...fine} />
        {/* Open book */}
        <path d="M0 -67Q-6 -72 -14 -70V-78Q-6 -80 0 -75Q6 -80 14 -78V-70Q6 -72 0 -67z" fill="var(--paper)" {...solid} />
        <path d="M0 -75V-67" {...fine} />
        {/* Head, hair and laurel wreath */}
        <path d="M-3 -114H3V-107Q0 -104 -3 -107z" fill={bronze} {...solid} />
        <path d="M-7.5 -115Q-10 -129 0 -130Q10 -129 7.5 -115Q0 -110 -7.5 -115z" fill="var(--edge)" {...solid} />
        <path d="M-5 -122Q0 -127 5 -122Q5.5 -112 0 -110.5Q-5.5 -112 -5 -122z" fill={bronze} stroke="none" />
        <path d="M-7.6 -120q0.4 -4 3.2 -5.4M-4.6 -124.5q1.6 -3 4.4 -2.8M7.6 -120q-0.4 -4 -3.2 -5.4M4.6 -124.5q-1.6 -3 -4.4 -2.8" fill="none" stroke={bronze} strokeWidth="1.8" strokeLinecap="round" />
      </g>
    </g>
  );
}

type Walker = { a: [number, number]; b: [number, number]; at: number; t: number; s: number; look: number };
const walkers: Walker[] = [
  { a: [-30, 494], b: [1630, 494], at: 0.27, t: 95, s: 1.1, look: 0 },
  { a: [-30, 494], b: [1630, 494], at: 0.63, t: 82, s: 1.05, look: 1 },
  { a: [1630, 488], b: [-30, 488], at: 0.2, t: 88, s: 1, look: 2 },
  { a: [1630, 488], b: [-30, 488], at: 0.66, t: 104, s: 1, look: 0 },
  { a: [728, 548], b: [764, 448], at: 0.45, t: 34, s: 1.15, look: 1 },
  { a: [838, 448], b: [884, 548], at: 0.55, t: 38, s: 1.15, look: 2 },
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

type FlockShape = { y: number; s: number; t: number; at: number; x: number; birds: [number, number][]; back?: boolean; extra?: boolean };
/** A V of birds, uneven like a real one. */
const vee = (count: number): [number, number][] =>
  Array.from({ length: count }, (_, i) => {
    const row = Math.ceil(i / 2);
    return [-row * 15 + (i % 3) * 2, (i % 2 ? -1 : 1) * row * 7.5 + ((i * 5) % 4)];
  });
// "at" is how far along its way a flock starts, so the sky is never empty.
const flocks: FlockShape[] = [
  { y: 0, s: 1.35, t: 46, at: 0.4, x: 1080, birds: [[0, 0], [15, 7], [29, 3], [-14, 9], [44, 13]] },
  { y: -34, s: 1.1, t: 64, at: 0.68, x: 560, birds: vee(11) },
  { y: 40, s: 0.85, t: 74, at: 0.16, x: 930, birds: [[0, 0], [17, -6], [31, 5], [52, -2], [-19, 8], [8, 15]], back: true },
  { y: -22, s: 1.5, t: 38, at: 0.86, x: 300, birds: [[0, 0], [22, 9], [-20, 12]] },
  { y: -40, s: 0.8, t: 88, at: 0.27, x: 1330, birds: vee(9), extra: true },
  { y: 14, s: 1.2, t: 52, at: 0.74, x: 520, birds: [[0, 0], [19, 6], [40, -3]], back: true, extra: true },
];

function Flock({ y, s, t, at, x, birds, back, extra }: FlockShape) {
  return (
    <g transform={`translate(${back ? VIEW.w : 0} ${y})${back ? " scale(-1 1)" : ""}`}>
      <g className={`flock ${extra ? "is-extra" : ""}`} style={{ "--t": `${t}s`, "--d": `${n(-t * at)}s`, "--x": `${x}px` } as CSSProperties}>
        <g transform={`scale(${s})`}>
          {birds.map(([bx, by], i) => (
            <path key={i} className="bird" d={`M${bx - 5} ${by - 2}q3 -2.4 5 2q2 -4.4 5 -2`} fill="none" stroke="var(--near)" strokeWidth="1.2" strokeLinecap="round" vectorEffect={LINE} style={{ animationDelay: `${n(i * -0.37)}s`, animationDuration: `${n(0.42 + ((i * 3) % 5) * 0.05)}s` }} />
          ))}
        </g>
      </g>
    </g>
  );
}

const LINE = "non-scaling-stroke";
const widths = { far: 1, tower: 0.8, near: 0.75, campus: 0.85 };

const inks = { far: "var(--far)", tower: "var(--tower)", near: "var(--near)", campus: "var(--near)" };

const heroDelay = (p: Piece) => (p.tone === "far" ? 0 : p.tone === "tower" ? 120 : p.tone === "near" ? 250 : 500) + Math.max(0, p.x) * 0.35;

function Building({ p, i, delay, wakes }: { p: Piece; i: number; delay: number; wakes: boolean }) {
  const [lit, setLit] = useState<"never" | "on" | "off">("never");
  const on = lit === "on";
  return (
    <g
      className={`rise ${wakes ? "wakes" : ""} ${on ? "is-awake" : ""}`}
      style={{ animationDelay: `${Math.round(delay)}ms` }}
      onPointerEnter={wakes ? () => setLit("on") : undefined}
      onPointerLeave={wakes ? () => setLit("off") : undefined}
    >
      <path d={p.body} fill="var(--paper)" stroke={p.tone === "campus" ? "var(--edge)" : inks[p.tone]} strokeWidth={widths[p.tone] * 1.4} strokeLinejoin="round" vectorEffect={LINE} />
      {p.lights && <path d={p.lights} fill="var(--lit)" className={on ? "hidden" : `lights lights-${i % 4} ${p.tone === "far" ? "lights-far" : ""}`} />}
      <path d={p.detail} fill="none" stroke={inks[p.tone]} strokeWidth={widths[p.tone]} opacity={p.tone === "near" || p.tone === "tower" ? 0.7 : undefined} vectorEffect={LINE} />
      {lit !== "never" && (
        <g className={`neon ${on ? "is-on" : ""}`} fill="#7cc4f2">
          {windows(p).map((d, k) => <path key={k} d={d} />)}
        </g>
      )}
    </g>
  );
}

/** With "wakes", the windows of the building under the pointer light up in light blue. */
function Drawn({ pieces, delay = heroDelay, wakes = false }: { pieces: Piece[]; delay?: (p: Piece) => number; wakes?: boolean }) {
  return pieces.map((p, i) => <Building key={i} p={p} i={i} delay={delay(p)} wakes={wakes} />);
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
      aria-label="Line drawing of students walking across a campus with the Alma Mater statue on the steps of a domed library, in front of Manhattan rooftops and skyscrapers, with birds overhead"
    >
      {/* Each layer is its own picture, so moving one never redraws the others. */}
      <svg {...sheet} className="layer" data-depth="1.5">
        <g className="sweep">
          <path d={clouds} fill="none" stroke="var(--far)" strokeWidth="0.9" vectorEffect={LINE} />
        </g>
      </svg>
      <svg {...sheet} className="layer" data-depth="3">
        <Drawn pieces={far} wakes />
      </svg>
      <svg {...sheet} className="layer" data-depth="4.5">
        <Drawn pieces={towers} wakes />
      </svg>
      <svg {...sheet} className="layer" data-depth="7">
        <Drawn pieces={middle} wakes />
      </svg>
      <svg {...sheet} className="layer" data-depth="13">
        <g>
          <path d={`M-60 ${GROUND}H1660V560H-60z`} fill="var(--paper)" />
          <path className="sweep" d={`M-60 ${GROUND}H1660${cross}`} fill="none" stroke="var(--near)" strokeWidth="1" vectorEffect={LINE} />
          <path className="sweep" d={walk + lawn + shade} fill="none" stroke="var(--far)" strokeWidth="1.1" vectorEffect={LINE} />
          <Trees />
          <path d={lamps} fill="var(--paper)" stroke="var(--near)" strokeWidth="1" vectorEffect={LINE} />
          <AlmaMater />
        </g>
      </svg>
      <svg {...sheet} className="layer is-life" data-depth="13">
        {flocks.map((f, i) => (
          <Flock key={i} {...f} />
        ))}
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
      <SkylineLife />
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
    <svg viewBox={`${x} ${y} ${w} ${h}`} preserveAspectRatio="xMaxYMax meet" className={`skyline overflow-visible ${className}`} aria-hidden="true">
      <Drawn pieces={v.pieces.map((p) => (p.tone === "far" ? { ...p, tone: "near" } : p))} delay={(p) => 80 + Math.max(0, p.x - x!) * 0.8} />
      {v.trees.map((t, i) => (
        <g key={i} transform={`translate(0 ${y! + h! - t.base})`}><Trees items={[t]} delay={() => 420} /></g>
      ))}
      {v.people.map((i) => (
        <g key={i} transform={`translate(${x! + w! * (0.3 + 0.22 * i)} ${y! + h! - 0.5})`} stroke="var(--edge)" strokeWidth="1.2" strokeLinecap="round" fill="var(--edge)">
          <path d="M0 -9L-2.5 0M0 -9L3 0" />
          <path d="M-2.6 -9L-2 -17.5H2L2.6 -9z" />
          <circle cx="0.3" cy="-20.6" r="2.2" />
        </g>
      ))}
      <path d={`M${x! - 4000} ${y! + h!}H${x! + w! + 4000}`} stroke="var(--edge)" strokeWidth="1.2" vectorEffect={LINE} />
    </svg>
  );
}

/** Every window of a building, in three handfuls, so they come on a moment apart. */
function windows(p: Piece) {
  const r = random(Math.round(p.x * 11) + 5);
  const lit = ["", "", ""];
  const grow = p.tone === "far" ? 0.55 : p.tone === "near" ? 0.4 : 0; // a lit window looks larger than a dark one
  for (const [x1, y1, x2, y2, dx, dy, w, h] of p.grids ?? []) {
    for (let y = y1; y < y2; y += dy) for (let x = x1; x < x2; x += dx) lit[Math.floor(r() * 3)] += box(x - grow, y - grow, w + grow * 2, h + grow * 2);
  }
  (p.arches ?? "").split(/(?<=z)/).forEach((d) => (lit[Math.floor(r() * 3)] += d));
  return lit;
}

const neon = ["#ffffff", "#ff5a52", "#ffd84d", "#4da3ff", "#4fe08a", "#ff9d3d", "#b18cff", "#ff7ac6"];
/**
 * At night the towers stand side by side, each clear of the next. By day they are faint, and overlap like a
 * real city. One that would have to move far is left out, and so are tall ones in front of the bar of the G,
 * or the name behind them reads PEVC.
 */
const night = (() => {
  let end = -Infinity;
  const row: { p: Piece; dx: number }[] = [];
  for (const p of far) {
    const x = Math.max(p.x, end + 4);
    const top = p.grids![0]![1];
    if (x - p.x > 20 || (x + p.w > 1368 && x < 1535 && top < 262)) continue;
    end = x + p.w;
    row.push({ p, dx: x - p.x });
  }
  return [...row, ...near.map((p) => ({ p, dx: 0 }))];
})();

/** One building at night. Pointing at it turns on all its windows, in its own color. */
function NightBuilding({ piece, dx, i }: { piece: Piece; dx: number; i: number }) {
  // The windows are only worked out when they are first needed, which keeps every page light.
  const [lit, setLit] = useState<"never" | "on" | "off">("never");
  const front = piece.tone === "near";
  return (
    <g transform={dx ? `translate(${n(dx)})` : undefined} onPointerEnter={() => setLit("on")} onPointerLeave={() => setLit("off")}>
      <path d={piece.body} fill="var(--paper)" stroke="var(--near)" strokeWidth={front ? 1.2 : 1} vectorEffect={LINE} />
      <path d={piece.lights} fill="var(--lit)" className={lit === "on" ? "hidden" : `lights lights-${(i % 3) + (front ? 1 : 0)}`} />
      {lit !== "never" && (
        <g className={`neon ${lit === "on" ? "is-on" : ""}`} fill={neon[i % neon.length]}>
          {windows(piece).map((d, k) => <path key={k} d={d} />)}
        </g>
      )}
    </g>
  );
}

/** The same city after dark, along the bottom of every page. */
export function NightCity({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 170 1600 270" preserveAspectRatio="xMidYMax slice" className={`skyline is-night overflow-visible ${className}`} aria-hidden="true">
      <path d="M0 300H1600V440H0z" fill="var(--paper)" />
      {night.map(({ p, dx }, i) => <NightBuilding key={i} piece={p} dx={dx} i={i} />)}
    </svg>
  );
}
