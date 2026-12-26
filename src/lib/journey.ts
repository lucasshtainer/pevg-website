// The climb behind the member's path. x and y both run from 0 to 1, y downwards.
export const WIDTH = 1000;
export const HEIGHT = 200;
const STAGES = 5;
const LOW = 0.9;
const HIGH = 0.26;
const LANDING = 0.42; // share of each stage spent on its landing, before the next rise
const SLOPE = 0.16; // how much of each rise already happens on the landing

/** Height of the line anywhere along it: five landings, each a little higher, joined by smooth rises. */
export function heightAt(x: number): number {
  const step = (LOW - HIGH) / (STAGES - 1);
  const at = Math.min(STAGES - 1e-6, Math.max(0, x * STAGES));
  const stage = Math.floor(at);
  const t = at - stage;
  const landing = SLOPE * Math.min(1, t / LANDING);
  const k = Math.max(0, (t - LANDING) / (1 - LANDING));
  // The last stage has nothing above it, so it stays on its landing.
  const rise = stage === STAGES - 1 ? 0 : (1 - SLOPE) * k * k * (3 - 2 * k);
  return LOW - step * (stage + landing + rise);
}

/** Where each of the five stages stands on the line. */
export const stagePoints = Array.from({ length: STAGES }, (_, i) => ({ x: i / STAGES, y: heightAt(i / STAGES) }));

/** The flag at the top, near the end of the last landing. */
export const FLAG = { x: 0.965, y: heightAt(0.965) };

const at = (x: number, y: number) => `${(x * WIDTH).toFixed(1)} ${(y * HEIGHT).toFixed(1)}`;

export const climb = Array.from({ length: 201 }, (_, i) => `${i ? "L" : "M"}${at(i / 200, heightAt(i / 200))}`).join("");

/** Upright shading down to the ground. Every stage is ruled more closely than the one before. */
export const shading = Array.from({ length: STAGES }, (_, stage) => {
  const count = 12 + stage * 9;
  return Array.from({ length: count }, (_, i) => {
    const x = (stage + (i + 0.5) / count) / STAGES;
    return `M${at(x, heightAt(x))}V${HEIGHT}`;
  }).join("");
}).join("");
