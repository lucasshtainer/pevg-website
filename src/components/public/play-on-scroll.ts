import { SEEN_KEY } from "./opening-script";

/** Set while the effect restarts, so a restart in development does not count as leaving. */
let leaving = 0;

type Timing = {
  /** Milliseconds to finish without any more scrolling. */
  alone: number;
  /** And with a lot of it. */
  fastest: number;
  /** Pixels of scrolling that play all of it. */
  scroll: number;
  /** Milliseconds to fade out at the end. */
  fade: number;
};
type Show = {
  /** False when this browser cannot show it. The page then opens at once. */
  can: () => boolean;
  /** Gets everything ready, and again when the window changes before the start. */
  lay: () => void;
  /** Draws one moment, from 0 to 1. */
  draw: (done: number) => void;
};

/**
 * Plays an opening that follows the scrolling. It waits for the visitor. Once begun it also keeps moving by
 * itself, so nobody has to scroll to the end. A second click, tap or key skips it. Returns the clean-up.
 */
export function playOnScroll(name: "paint" | "zoom" | "chart", { alone, fastest, scroll, fade }: Timing, { can, lay, draw }: Show) {
  const root = document.documentElement;
  const classes = ["opening", "opening-run", "opening-land", `opening-as-${name}`];
  clearTimeout(leaving);
  if (!root.classList.contains(`opening-as-${name}`)) return;
  window.__pevgOpening = true;
  let frame = 0;
  let timers: number[] = [];
  let started = false;
  let over = false;
  let done = 0; // how much has played, 0 to 1
  let wanted = 0; // how much the scrolling asked for
  let last = 0;
  let w = window.innerWidth;

  function finish() {
    if (over) return;
    stop();
    root.classList.add("opened");
    root.classList.remove(...classes);
    try {
      sessionStorage.setItem(SEEN_KEY, "1");
    } catch {}
    settle();
    window.dispatchEvent(new Event("pevg:opened"));
  }

  /** A trackpad keeps sending after the fingers stop. The rest of that push must not move the page. */
  function settle() {
    let seen = performance.now();
    let force = Infinity;
    const until = seen + 1300;
    const hold = (e: WheelEvent) => {
      const now = performance.now();
      const size = Math.abs(e.deltaY);
      // A glide only gets weaker. A pause or a stronger push is the visitor scrolling the page.
      if (now - seen > 150 || now > until || size > force * 1.6 + 8) return window.removeEventListener("wheel", hold);
      if (e.cancelable) e.preventDefault();
      seen = now;
      force = size;
    };
    window.addEventListener("wheel", hold, { passive: false });
    window.setTimeout(() => window.removeEventListener("wheel", hold), 1300);
  }

  const tick = () => {
    const now = performance.now();
    const passed = now - last;
    last = now;
    const slow = passed / alone;
    wanted = Math.max(wanted, done + slow);
    done = Math.min(1, done + Math.max(slow, Math.min(passed / fastest, (wanted - done) * Math.min(1, passed / 110))));
    draw(done);
    if (done < 1) frame = requestAnimationFrame(tick);
    else {
      root.classList.add("opening-land");
      timers.push(window.setTimeout(finish, fade));
    }
  };

  function start() {
    if (started || over) return;
    started = true;
    try {
      sessionStorage.setItem(SEEN_KEY, "1");
    } catch {}
    if (!can()) return finish();
    w = window.innerWidth;
    root.classList.add("opening-run", "opened");
    // A timer, not the drawing, has the last word, so a frozen canvas cannot trap anyone.
    timers = [window.setTimeout(finish, alone + fade + 240)];
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }

  const scrolled = (pixels: number) => {
    start();
    wanted = Math.min(1, wanted + Math.abs(pixels) / scroll);
  };
  // Holding the scroll from the start means the browser always asks first, also in the instant the opening ends.
  const onWheel = (e: WheelEvent) => {
    if (e.cancelable) e.preventDefault();
    scrolled(e.deltaY * (e.deltaMode === 1 ? 18 : e.deltaMode === 2 ? window.innerHeight : 1));
  };
  const onPointer = (e: PointerEvent) => {
    if (e.pointerType === "touch") return;
    if (started) finish();
    else start();
  };
  const onKey = (e: KeyboardEvent) => {
    if (["Shift", "Control", "Alt", "Meta"].includes(e.key)) return;
    if (e.repeat) scrolled(60);
    else if (started) finish();
    else start();
  };
  // A swipe paints. A tap starts it, and another tap skips it.
  let finger = 0;
  let moved = 0;
  let first = false;
  const onTouch = (e: TouchEvent) => {
    const y = e.touches[0]?.clientY ?? 0;
    if (e.type === "touchstart") {
      first = !started;
      moved = 0;
      start();
    } else if (e.type === "touchmove") {
      moved += Math.abs(y - finger);
      scrolled((y - finger) * 2);
    } else if (!first && moved < 10) finish();
    finger = y;
  };
  const touches = ["touchstart", "touchmove", "touchend"] as const;
  const onResize = () => {
    if (!started) lay();
    // Phones resize the window when their address bar moves. Only a real change ends the painting.
    else if (window.innerWidth !== w) finish();
  };
  lay();
  window.addEventListener("wheel", onWheel, { passive: false });
  window.addEventListener("pointerdown", onPointer);
  window.addEventListener("keydown", onKey);
  touches.forEach((t) => window.addEventListener(t, onTouch, { passive: true }));
  window.addEventListener("resize", onResize);
  function stop() {
    over = true;
    cancelAnimationFrame(frame);
    timers.forEach(clearTimeout);
    window.removeEventListener("wheel", onWheel);
    window.removeEventListener("pointerdown", onPointer);
    window.removeEventListener("keydown", onKey);
    touches.forEach((t) => window.removeEventListener(t, onTouch));
    window.removeEventListener("resize", onResize);
  }
  return () => {
    stop();
    leaving = window.setTimeout(() => root.classList.remove(...classes));
  };
}
