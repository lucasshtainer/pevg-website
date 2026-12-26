"use client";
import { type CSSProperties, useEffect, useRef } from "react";
import { curve, HEIGHT, LEVEL, stagePoints, WIDTH } from "@/lib/journey";

type Props = { title: string; stages: { name: string; text: string }[]; note: string };

/** The J-curve, drawn as the visitor scrolls. Without JavaScript it is simply complete. */
export function Journey({ title, stages, note }: Props) {
  const section = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = section.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    const marks = [...el.querySelectorAll<HTMLElement>("[data-stage]")];
    const update = () => {
      frame = 0;
      const box = el.getBoundingClientRect();
      const screen = window.innerHeight;
      const pinned = box.height > screen * 1.5 && window.innerWidth >= 1024;
      // Pinned: from the section half on screen until it unpins. Otherwise: while it passes by.
      const p = pinned
        ? (screen * 0.45 - box.top) / (box.height - screen + screen * 0.3)
        : (screen * 0.62 - box.top) / Math.max(1, box.height - screen * 0.1);
      const progress = Math.min(1, Math.max(0, p));
      el.style.setProperty("--p", progress.toFixed(4));
      for (const m of marks) m.toggleAttribute("data-off", progress < Number(m.dataset.stage) - 0.001 || progress === 0);
    };
    const queue = () => {
      frame ||= requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", queue);
      window.removeEventListener("resize", queue);
    };
  }, []);

  return (
    <section ref={section} className="journey bg-white">
      <div className="journey-pin py-14 sm:py-20 lg:py-10">
        <div className="wrap">
          <h2 className="title-lg max-lg:mb-2">{title}</h2>
          <div className="max-lg:sticky max-lg:top-16 max-lg:z-10 max-lg:-mx-1 max-lg:bg-white max-lg:px-1 max-lg:pt-6 max-lg:pb-5">
            <div className="relative h-28 sm:h-40 lg:mt-10 lg:h-[min(38vh,22rem)]">
              <div className="absolute inset-x-0 h-px bg-columbia" style={{ top: `${LEVEL * 100}%` }} />
              <div className="journey-clip absolute -inset-y-2 inset-x-0 overflow-hidden">
                <div className="h-full py-2">
                  <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="none" className="size-full overflow-visible" aria-hidden="true">
                    <path d={curve} fill="none" stroke="var(--color-mid)" strokeWidth="3" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
                  </svg>
                </div>
              </div>
              {stagePoints.map(({ x, y }, i) => (
                <div key={i} data-stage={x} className="absolute bottom-0 w-px" style={{ left: `${x * 100}%`, top: `${y * 100}%` } as CSSProperties}>
                  <span className="absolute inset-y-0 -bottom-8 left-0 hidden w-px bg-columbia lg:block" />
                  <span className="absolute -top-[7px] -left-[7px] size-[15px] rounded-full border-2 border-mid bg-white" />
                  <span className="journey-dot absolute -top-[7px] -left-[7px] size-[15px] rounded-full bg-navy" />
                </div>
              ))}
            </div>
          </div>
          <ol className="lg:mt-8 lg:grid lg:grid-cols-5">
            {stages.map((s, i) => (
              <li key={i} className="grid grid-cols-[7.5rem_1fr] gap-x-4 border-t border-line py-5 lg:block lg:border-0 lg:py-0 lg:pr-8 lg:pl-0">
                <h3 className="title-md max-lg:text-xl">{s.name}</h3>
                {s.text && <p className="break-words lg:mt-2">{s.text}</p>}
              </li>
            ))}
          </ol>
          {note && <p className="mt-6 max-w-[42rem] text-base text-muted lg:mt-10">{note}</p>}
        </div>
      </div>
    </section>
  );
}
