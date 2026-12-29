"use client";
import { type CSSProperties, useEffect, useRef } from "react";
import logo from "@/assets/logo.webp";
import { SEEN_KEY } from "./opening-script";

/**
 * The second opening. Strips of the logo slide in from both sides and lock together, then the finished
 * logo shrinks into its place in the menu while the cover slides apart along the same strips.
 * It plays by itself in about two seconds, and any key, click, tap or scroll skips it.
 */
const STRIPS = 9;
const FLY = 1250; // the logo is whole and has rested for a moment
const LAND = 1380;
const END = 2250;

/** Set while the effect restarts, so a restart in development does not count as leaving. */
let leaving = 0;
const classes = ["opening", "opening-run", "opening-fly", "opening-land", "opening-as-logo"];

export function LogoOpening() {
  const mark = useRef<HTMLDivElement>(null);
  const whole = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const root = document.documentElement;
    clearTimeout(leaving);
    if (!root.classList.contains("opening-as-logo")) return;
    window.__pevgOpening = true;
    let timers: number[] = [];
    let over = false;
    const types = ["wheel", "touchstart", "pointerdown", "keydown"] as const;

    const stop = () => {
      over = true;
      timers.forEach(clearTimeout);
      timers = [];
      types.forEach((t) => window.removeEventListener(t, onInput));
      window.removeEventListener("resize", finish);
    };
    const onInput = (e: Event) => {
      if (e instanceof KeyboardEvent && (e.repeat || ["Shift", "Control", "Alt", "Meta"].includes(e.key))) return;
      finish();
    };
    function finish() {
      if (over) return;
      stop();
      root.classList.add("opened");
      root.classList.remove(...classes);
      try {
        sessionStorage.setItem(SEEN_KEY, "1");
      } catch {}
      window.dispatchEvent(new Event("pevg:opened"));
    }
    const fly = () => {
      const from = mark.current?.getBoundingClientRect();
      const to = document.querySelector("header .site-logo")?.getBoundingClientRect();
      if (from && to?.width && mark.current) {
        mark.current.style.transform = `translate(${to.left - from.left}px, ${to.top - from.top}px) scale(${to.width / from.width}, ${to.height / from.height})`;
      }
      root.classList.add("opening-fly", "opened");
    };
    const run = () => {
      if (over) return;
      root.classList.add("opening-run");
      // Timers, not animation events, decide when it ends, so nothing can leave the cover in place.
      timers = [window.setTimeout(fly, FLY), window.setTimeout(() => root.classList.add("opening-land"), LAND), window.setTimeout(finish, END)];
    };
    types.forEach((t) => window.addEventListener(t, onInput, { passive: true }));
    window.addEventListener("resize", finish);
    // Starts once the logo is ready, or without waiting any longer than this.
    let begun = false;
    const begin = () => {
      if (!begun) run();
      begun = true;
    };
    const patience = window.setTimeout(begin, 1200);
    void whole.current?.decode().then(begin, begin);
    return () => {
      stop();
      clearTimeout(patience);
      leaving = window.setTimeout(() => root.classList.remove(...classes));
    };
  }, []);

  const strips = Array.from({ length: STRIPS }, (_, i) => ({ "--i": i, "--side": i % 2 ? 1 : -1 }) as CSSProperties);
  return (
    <div className="opening-screen fixed inset-0 z-50 touch-none overflow-hidden select-none" aria-hidden="true">
      {["is-under", "is-over"].map((layer) => (
        <div key={layer} className={`logo-cover ${layer}`}>
          {strips.map((style, i) => <span key={i} style={style} />)}
        </div>
      ))}
      <div className="absolute inset-0 flex items-center justify-center">
        <div ref={mark} className="logo-mark" style={{ aspectRatio: `${logo.width} / ${logo.height}` }}>
          {strips.map((style, i) => (
            <span key={i} className="logo-strip" style={style}>
              {/* eslint-disable-next-line @next/next/no-img-element -- one picture, cut into strips */}
              <img src={logo.src} alt="" />
            </span>
          ))}
          {/* eslint-disable-next-line @next/next/no-img-element -- the same picture, whole */}
          <img ref={whole} src={logo.src} alt="" className="logo-whole" />
        </div>
      </div>
    </div>
  );
}
