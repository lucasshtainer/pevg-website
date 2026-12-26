"use client";
import { useId } from "react";

// The turned-line ornament found on share certificates and banknotes. Each name or event
// gets its own, worked out from its text, so it stays the same on every visit.

const hash = (text: string) => [...text].reduce((h, c) => Math.imul(h ^ c.codePointAt(0)!, 16777619) >>> 0, 2166136261);

function wave(petals: number, depth: number): string {
  let d = "";
  const steps = petals * 14;
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    const r = 100 * (1 + depth * Math.sin(a * petals));
    d += `${i ? "L" : "M"}${(r * Math.cos(a)).toFixed(1)} ${(r * Math.sin(a)).toFixed(1)}`;
  }
  return `${d}z`;
}

/** Two woven bands. Each is a single wavy ring, turned a little for every copy. */
export function Rosette({ from, className = "" }: { from: string; className?: string }) {
  const id = useId();
  const seed = hash(from);
  const petals = 9 + (seed % 8);
  const depth = 0.12 + ((seed >>> 8) % 7) / 100;
  const copies = 9;
  return (
    <svg viewBox="-128 -128 256 256" className={`rosette ${className}`} fill="none" stroke="currentColor" aria-hidden="true">
      <defs>
        <path id={id} d={wave(petals, depth)} vectorEffect="non-scaling-stroke" />
      </defs>
      {[1.06, 0.76].flatMap((size, band) =>
        Array.from({ length: copies }, (_, i) => (
          <use key={`${band}-${i}`} href={`#${id}`} transform={`rotate(${((360 / petals / copies) * i).toFixed(2)}) scale(${(size * (1 - i * 0.012)).toFixed(3)})`} />
        )),
      )}
    </svg>
  );
}
