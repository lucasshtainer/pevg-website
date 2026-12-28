"use client";
import { type View, Vignette } from "@/components/public/skyline";
import type { Art, Tone } from "@/lib/tabs";

type Props<T extends string> = { legend: string; options: Record<T, string>; value: T; onChange: (value: T) => void };

const card = "block cursor-pointer rounded-sm border border-[#8593a6] p-2 has-checked:border-navy has-checked:ring-2 has-checked:ring-navy has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-mid";
const swatch: Record<Tone, string> = { blue: "bg-columbia", white: "border border-line bg-white", navy: "bg-navy" };

export function TonePicker({ legend, options, value, onChange }: Props<Tone>) {
  return (
    <fieldset>
      <legend className="font-medium text-navy">{legend}</legend>
      <div className="mt-2 grid grid-cols-3 gap-3">
        {(Object.keys(options) as Tone[]).map((key) => (
          <label key={key} className={card}>
            <input type="radio" name="tone" className="sr-only" checked={value === key} onChange={() => onChange(key)} />
            <span className={`block h-12 ${swatch[key]}`} />
            <span className="mt-2 block text-sm font-medium text-navy">{options[key]}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function ArtPicker({ legend, options, value, onChange }: Props<Art>) {
  return (
    <fieldset>
      <legend className="font-medium text-navy">{legend}</legend>
      <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {(Object.keys(options) as Art[]).map((key) => (
          <label key={key} className={card}>
            <input type="radio" name="art" className="sr-only" checked={value === key} onChange={() => onChange(key)} />
            <span className="still block h-20 overflow-hidden bg-columbia px-1 pt-2">
              {key !== "none" && <Vignette view={key satisfies View} className="is-blue-paper size-full" />}
            </span>
            <span className="mt-2 block text-sm font-medium text-navy">{options[key]}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
