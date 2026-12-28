"use client";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

/**
 * Click or tap an empty part of a page and a small lion drops in. It lands on the words,
 * runs along them, jumps to the next line it can reach, and leaves at the bottom of the screen.
 *
 * Each lion is one small element moved with a transform, so the page itself is never redrawn.
 * Nothing runs until the first click, and nothing at all with reduced motion.
 */

const MOST = 8;
const LIFE = 22; // seconds
const GRAVITY = 1900;
const HALF = 15; // half the distance between the front and back feet

type Ledge = { x1: number; x2: number; y: number };
type Lion = {
  el: HTMLElement;
  x: number;
  y: number;
  vx: number;
  vy: number;
  dir: 1 | -1;
  on: Ledge | null;
  speed: number;
  age: number;
  /** Seconds until it does something on its own, and how long it still sits. */
  think: number;
  sit: number;
  squash: number;
};

const drawing = `<svg viewBox="-27 -38 54 42" width="54" height="42" class="lion-art">
<g class="lion-line">
<path class="lion-tail" d="M-15 -17C-23 -17 -21 -28 -25 -29" fill="none"/><circle class="lion-tail lion-dark" cx="-25" cy="-30" r="2.6"/>
<path class="lion-leg is-b" d="M-10 -11V-1h3.4"/><path class="lion-leg is-a" d="M9 -11V-1h3.4"/>
<rect class="lion-body" x="-17" y="-21" width="30" height="13" rx="6.5"/>
<path class="lion-leg is-a" d="M-14 -11V-1h3.4"/><path class="lion-leg is-b" d="M5 -11V-1h3.4"/>
<g class="lion-head"><path class="lion-dark" d="M13 -36l3.4 2.2 4-.4 1.7 3.6 3.2 2.4-1.2 3.8.6 4-3.7 1.7-2.4 3.2-3.9-1-4 1-2.3-3.3-3.7-1.7.6-4-1.2-3.8 3.2-2.4 1.7-3.6z"/>
<circle class="lion-body" cx="16.5" cy="-24.5" r="6.6"/><circle class="lion-eye" cx="18.2" cy="-26" r="1.15"/><path class="lion-eye" d="M21.2 -24.6h3l-1.5 2z"/></g>
</g></svg>`;

/** Everything a lion can stand on, in page coordinates: lines of text, pictures and the campus lawn. */
function findLedges(): Ledge[] {
  const ledges: Ledge[] = [];
  const top = window.scrollY;
  const near = (r: DOMRect) => r.width > 0 && r.bottom > -300 && r.top < window.innerHeight * 1.6;
  const range = document.createRange();
  for (const area of document.querySelectorAll("#main, footer")) {
    const texts = document.createTreeWalker(area, NodeFilter.SHOW_TEXT);
    while (texts.nextNode()) {
      const node = texts.currentNode as Text;
      const parent = node.parentElement;
      if (!node.data.trim() || !parent || !near(parent.getBoundingClientRect()) || parent.closest(".opening-screen, .sr-only, .footer-mark, svg, script")) continue;
      range.selectNodeContents(node);
      for (const r of range.getClientRects()) {
        // The box of a line starts above its letters. This is about where the capitals begin.
        if (r.width > 3) ledges.push({ x1: r.left, x2: r.right, y: r.top + top + r.height * 0.24 });
      }
    }
  }
  for (const el of document.querySelectorAll("#main .portrait, #main .btn")) {
    const r = el.getBoundingClientRect();
    if (near(r)) ledges.push({ x1: r.left, x2: r.right, y: r.top + top });
  }
  const lawn = document.getElementById("skyline")?.getBoundingClientRect();
  if (lawn && near(lawn)) {
    const scale = Math.max(lawn.width / 1600, lawn.height / 540);
    ledges.push({ x1: 0, x2: window.innerWidth, y: lawn.bottom + top - 34 * scale });
  }
  // Join words that share a line, so the gaps between them are not cliffs.
  ledges.sort((a, b) => a.y - b.y || a.x1 - b.x1);
  const joined: Ledge[] = [];
  for (const l of ledges) {
    const mate = joined.findLast((m) => Math.abs(m.y - l.y) < 3 && l.x1 - m.x2 < 34 && m.x1 - l.x2 < 34);
    if (mate) {
      mate.x1 = Math.min(mate.x1, l.x1);
      mate.x2 = Math.max(mate.x2, l.x2);
    } else joined.push({ ...l });
  }
  return joined.filter((l) => l.x2 - l.x1 > 24);
}

export function Lions() {
  const layer = useRef<HTMLDivElement>(null);
  const path = usePathname();

  useEffect(() => {
    const box = layer.current;
    if (!box || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let lions: Lion[] = [];
    let ledges: Ledge[] = [];
    let frame = 0;
    let last = 0;
    let looked = 0;

    const look = (now: number) => {
      ledges = findLedges();
      looked = now;
      // Text can move, such as in the carousel. A lion whose ground is gone falls.
      for (const lion of lions) if (lion.on) lion.on = ledges.find((l) => Math.abs(l.y - lion.y) < 5 && lion.x > l.x1 - HALF && lion.x < l.x2 + HALF) ?? null;
    };

    const leave = (lion: Lion) => {
      lions = lions.filter((l) => l !== lion);
      lion.el.classList.add("is-gone");
      window.setTimeout(() => {
        lion.el.remove();
        if (!lions.length && !box.childElementCount) box.style.height = "0";
      }, 260);
    };

    /** Aims a jump that lands on another ledge ahead, if one is in reach. */
    const jump = (lion: Lion) => {
      const from = lion.on;
      const options = ledges.filter((l) => {
        if (l === from) return false;
        const rise = lion.y - l.y;
        const gap = lion.dir > 0 ? l.x1 - lion.x : lion.x - l.x2;
        const depth = lion.dir > 0 ? l.x2 - lion.x : lion.x - l.x1;
        return rise < 105 && rise > -170 && Math.abs(rise) > 8 && gap < 190 && depth > 40;
      });
      const goal = options[Math.floor(Math.random() * options.length)];
      lion.on = null;
      if (!goal) {
        // A hop for the fun of it.
        lion.vy = -430;
        lion.vx = lion.dir * lion.speed * 1.1;
        return;
      }
      const height = Math.max(0, lion.y - goal.y) + 38;
      lion.vy = -Math.sqrt(2 * GRAVITY * height);
      const time = (-lion.vy + Math.sqrt(lion.vy ** 2 + 2 * GRAVITY * (goal.y - lion.y))) / GRAVITY;
      const start = lion.dir > 0 ? Math.max(goal.x1 + 16, lion.x + 50) : Math.min(goal.x2 - 16, lion.x - 50);
      lion.vx = Math.max(-430, Math.min(430, (start - lion.x) / time));
    };

    const move = (lion: Lion, dt: number) => {
      const wide = document.documentElement.clientWidth;
      lion.age += dt;
      lion.squash = Math.max(0, lion.squash - dt * 5);
      if (lion.on) {
        lion.y = lion.on.y;
        if (lion.sit > 0) lion.sit -= dt;
        else {
          lion.x += lion.dir * lion.speed * dt;
          lion.think -= dt;
          const edge = lion.dir > 0 ? lion.on.x2 - lion.x : lion.x - lion.on.x1;
          const wall = lion.dir > 0 ? wide - lion.x : lion.x;
          if (wall < 26) lion.dir = -lion.dir as 1 | -1;
          else if (edge < 6) {
            // Jump at the end of most lines. Otherwise run straight off.
            if (Math.random() < 0.75) jump(lion);
            else {
              lion.on = null;
              lion.vx = lion.dir * lion.speed;
              lion.vy = 0;
            }
          } else if (lion.think <= 0) {
            lion.think = 0.7 + Math.random() * 1.6;
            const mood = Math.random();
            if (mood < 0.72) jump(lion);
            else if (mood < 0.86) lion.sit = 0.7 + Math.random() * 0.8;
          }
        }
      } else {
        const before = lion.y;
        lion.vy = Math.min(1100, lion.vy + GRAVITY * dt);
        lion.x += lion.vx * dt;
        lion.y += lion.vy * dt;
        if (lion.x < 26 || lion.x > wide - 26) {
          lion.x = Math.min(wide - 26, Math.max(26, lion.x));
          lion.dir = lion.x < wide / 2 ? 1 : -1;
          lion.vx = Math.abs(lion.vx) * lion.dir;
        }
        if (lion.vy > 0) {
          const floor = ledges.filter((l) => l.y >= before - 0.5 && l.y <= lion.y && lion.x > l.x1 - HALF && lion.x < l.x2 + HALF).sort((a, b) => a.y - b.y)[0];
          if (floor) {
            lion.on = floor;
            lion.y = floor.y;
            lion.squash = Math.min(1, lion.vy / 800);
            lion.vy = 0;
          }
        }
      }
      const state = lion.on ? (lion.sit > 0 ? "sit" : "run") : "air";
      if (lion.el.dataset.state !== state) lion.el.dataset.state = state;
      const tilt = lion.on ? 0 : Math.max(-16, Math.min(20, lion.vy / 34));
      lion.el.style.transform = `translate3d(${lion.x.toFixed(1)}px, ${lion.y.toFixed(1)}px, 0) scale(${lion.dir * (1 + lion.squash * 0.22)}, ${1 - lion.squash * 0.28}) rotate(${tilt.toFixed(1)}deg)`;
      const view = lion.y - window.scrollY;
      if (lion.age > LIFE || view > window.innerHeight + 120 || view < -500) leave(lion);
    };

    const tick = (now: number) => {
      frame = 0;
      // A slow or paused page moves them a little, never through a line.
      let dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (now - looked > 600) look(now);
      for (; dt > 0; dt -= 1 / 60) for (const lion of [...lions]) move(lion, Math.min(dt, 1 / 60));
      if (lions.length) frame = requestAnimationFrame(tick);
    };

    const drop = (x: number, y: number) => {
      if (lions.length >= (window.innerWidth < 640 ? MOST / 2 : MOST)) leave(lions[0]!);
      const el = document.createElement("div");
      el.className = "lion";
      el.innerHTML = drawing;
      box.style.height = `${document.documentElement.scrollHeight}px`;
      box.append(el);
      const dir = Math.random() < 0.5 ? -1 : 1;
      const lion: Lion = { el, x: Math.min(window.innerWidth - 30, Math.max(30, x)), y: y + window.scrollY, vx: dir * 30, vy: -260, dir, on: null, speed: 125 + Math.random() * 55, age: 0, think: 0.8 + Math.random(), sit: 0, squash: 0 };
      lions.push(lion);
      const now = performance.now();
      look(now);
      move(lion, 0);
      if (!frame) {
        last = now;
        frame = requestAnimationFrame(tick);
      }
    };

    // A press that stays put, so dragging, scrolling and selecting text never drop one.
    let press: { x: number; y: number; at: number } | null = null;
    const onDown = (e: PointerEvent) => {
      const busy = document.documentElement.classList.contains("opening") || (e.target as Element).closest?.("a, button, summary, input, label, header, [role=button], [role=group]");
      press = e.isPrimary && e.button === 0 && !busy ? { x: e.clientX, y: e.clientY, at: e.timeStamp } : null;
    };
    const onUp = (e: PointerEvent) => {
      if (press && Math.hypot(e.clientX - press.x, e.clientY - press.y) < 8 && e.timeStamp - press.at < 500) drop(press.x, press.y);
      press = null;
    };
    const onCancel = () => (press = null);
    const onResize = () => {
      if (lions.length) look(performance.now());
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("pointerup", onUp);
    document.addEventListener("pointercancel", onCancel);
    window.addEventListener("resize", onResize);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("pointerup", onUp);
      document.removeEventListener("pointercancel", onCancel);
      window.removeEventListener("resize", onResize);
      box.replaceChildren();
      box.style.height = "0";
    };
  }, [path]);

  return <div ref={layer} className="lions" aria-hidden="true" />;
}
