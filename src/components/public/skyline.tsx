import type { CSSProperties } from "react";
import { SkylinePause } from "./skyline-pause";

// An original drawing made entirely from code: far towers, brick rooftops with
// water tanks, and a made-up neoclassical campus. It is generated once from a
// fixed seed, so it is identical on the server and in every browser.

export const VIEW = { w: 1600, h: 540 };
const GROUND = 440;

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

type Piece = { x: number; body: string; detail: string; tone: "far" | "near" | "campus" };

function farTowers(): Piece[] {
  const r = random(116);
  const pieces: Piece[] = [];
  for (let x = -20; x < VIEW.w; ) {
    const w = 22 + r() * 34;
    // Two clusters of taller towers, like downtown and midtown seen from uptown.
    const lift = 120 * Math.exp(-(((x - 330) / 170) ** 2)) + 150 * Math.exp(-(((x - 1240) / 210) ** 2));
    const h = 60 + r() * 70 + lift * (0.55 + r() * 0.6);
    const top = 350 - h;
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
      body = `M${n(x)} ${n(top + 16)}L${n(cx)} ${n(top)}L${n(x + w)} ${n(top + 16)}V350H${n(x)}z`;
      detail = hatch(x + w * 0.62, top + 14, w * 0.38, h - 14, 3);
    } else {
      detail += hatch(x, top + 8, w * 0.6, h - 8, 7, true);
    }
    pieces.push({ x, body, detail, tone: "far" });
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
      box(x - 3, top - 4, w + 6, 5) +
      seg(x, top + 7, x + w, top + 7);
    const cols = Math.max(3, Math.floor(face / 15));
    const gapX = face / cols;
    const arched = r() > 0.6;
    for (let row = 0, y = top + 17; y < GROUND - 26; y += 21, row++) {
      for (let c = 0; c < cols; c++) {
        const wx = x + gapX * c + gapX / 2 - 3.4;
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
    pieces.push({ x, body, detail, tone: "near" });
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
  // Wings: cornice, string courses, tall arched windows, shaded right wall.
  detail += box(left - 5, wall, wide + 10, 7) + seg(left, wall + 15, left + wide, wall + 15);
  for (const wx of [left + 16, left + 44, cx + porch / 2 + 13, cx + porch / 2 + 41]) {
    detail += `M${n(wx)} ${n(base - 8)}v-58a8 8 0 0 1 16 0v58z` + hatch(wx, base - 66, 16, 58, 3) + seg(wx - 3, base - 8, wx + 19, base - 8);
  }
  detail += hatch(left + wide - 9, wall + 15, 9, base - wall - 15, 2.4);

  // Drum with small windows.
  const dl = cx - drumW / 2;
  detail += box(dl - 5, drumTop, drumW + 10, 6) + box(dl - 3, wall - 6, drumW + 6, 6);
  for (let i = 0; i < 11; i++) {
    const wx = dl + 6 + i * ((drumW - 12 - 8) / 10);
    detail += `M${n(wx)} ${n(wall - 14)}v-38a4 4 0 0 1 8 0v38z`;
  }
  detail += hatch(cx + drumW * 0.22, drumTop + 6, drumW * 0.28, wall - drumTop - 12, 3);

  // Dome: ribs curve to the top, with rings and closer lines on the shaded side.
  const rx = drumW / 2 - 4;
  const ry = drumTop - domeTop;
  for (let i = -8; i <= 8; i++) {
    const k = Math.sin((i / 9) * (Math.PI / 2));
    detail += `M${n(cx + rx * k)} ${n(drumTop)}Q${n(cx + rx * k * 0.98)} ${n(drumTop - ry * 0.72)} ${n(cx + rx * k * 0.14)} ${n(domeTop + 1)}`;
  }
  for (let i = 1; i < 9; i++) {
    const a = (i / 9) * (Math.PI / 2);
    const y = drumTop - ry * Math.sin(a);
    const half = rx * Math.cos(a);
    detail += seg(cx + half * 0.25, y, cx + half * 0.985, y);
  }
  // Lantern.
  detail += box(cx - 9, domeTop - 16, 18, 16) + hatch(cx - 9, domeTop - 16, 18, 16, 4) + seg(cx, domeTop - 26, cx, domeTop - 40);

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
  return { x: left, body, detail, tone: "campus" };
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

const far = farTowers();
const near = [...rooftops(-30, 372, 7), ...rooftops(1232, 1640, 23)];
const campus = [hall(392, 216), hall(992, 222), library(800)];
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
].map(([x, y, s], i) => tree(x!, y!, s!, i * 13 + 5));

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

const tones = {
  far: { stroke: "var(--color-columbia)", width: 1 },
  near: { stroke: "var(--color-mid)", width: 0.75 },
  campus: { stroke: "var(--color-mid)", width: 0.85 },
};

function Drawn({ pieces }: { pieces: Piece[] }) {
  return pieces.map((p, i) => (
    <g key={i} className="rise" style={{ animationDelay: `${Math.round((p.tone === "far" ? 0 : p.tone === "near" ? 250 : 500) + Math.max(0, p.x) * 0.35)}ms` }}>
      <path d={p.body} fill="#fff" stroke={tones[p.tone].stroke} strokeWidth={tones[p.tone].width * 1.4} strokeLinejoin="round" />
      <path d={p.detail} fill="none" stroke={tones[p.tone].stroke} strokeWidth={tones[p.tone].width} opacity={p.tone === "near" ? 0.7 : undefined} />
    </g>
  ));
}

export function Skyline({ className = "" }: { className?: string }) {
  return (
    <>
      <svg
        id="skyline"
        viewBox={`0 0 ${VIEW.w} ${VIEW.h}`}
        preserveAspectRatio="xMidYMax slice"
        className={`skyline block w-full ${className}`}
        role="img"
        aria-label="Line drawing of students walking across a campus with a domed library, in front of Manhattan rooftops and towers"
      >
        <Drawn pieces={far} />
        <Drawn pieces={near} />
        <Drawn pieces={campus} />
        <path d={`M0 ${GROUND}H1600V540H0z`} fill="#fff" />
        <path className="sweep" d={`M0 ${GROUND}H1600${cross}`} fill="none" stroke="var(--color-mid)" strokeWidth="1" />
        <path className="sweep" d={walk + lawn} fill="none" stroke="var(--color-columbia)" strokeWidth="1.1" />
        {trees.map((t, i) => (
          <g key={i} className="rise" style={{ animationDelay: `${Math.round(700 + t.x * 0.35)}ms` }}>
            <path d={t.body} fill="#fff" stroke="var(--color-mid)" strokeWidth="1" />
            <path d={t.detail} fill="none" stroke="var(--color-mid)" strokeWidth="0.75" opacity="0.8" />
          </g>
        ))}
        <path d={lamps} fill="#fff" stroke="var(--color-mid)" strokeWidth="1" />
        {walkers.map((w, i) => (
          <Person key={i} {...w} />
        ))}
      </svg>
      <SkylinePause />
    </>
  );
}

const farOutline = far.map((p) => p.body).join("");
const farDetail = far.map((p) => p.detail).join("");

/** Just the distant towers, used in the blue band at the top of inner pages. */
export function Towers({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="700 70 900 280" preserveAspectRatio="xMaxYMax slice" className={`skyline ${className}`} aria-hidden="true">
      <g stroke="var(--color-mid)" strokeWidth="0.8" fill="none">
        <path d={farOutline} fill="var(--color-columbia)" opacity="0.6" />
        <path d={farDetail} opacity="0.4" />
      </g>
    </svg>
  );
}
