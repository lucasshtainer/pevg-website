"use client";
import { type CSSProperties, useEffect, useRef } from "react";
import { climb, FLAG, HEIGHT, heightAt, shading, stagePoints, WIDTH } from "@/lib/journey";
import { Words } from "./words";

type Props = { title: string; stages: { name: string; text: string }[]; note: string };

/** A member's path: a climb with five landings, drawn as the visitor scrolls. Without JavaScript it is simply complete. */
export function Journey({ title, stages, note }: Props) {
  const section = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const tip = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = section.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    const pin = el.firstElementChild as HTMLElement;
    let pinned = false;
    let stop = 0;
    const measure = () => {
      const style = getComputedStyle(pin);
      pinned = style.position === "sticky";
      stop = parseFloat(style.top) || 0;
      queue();
    };
    const marks = [...el.querySelectorAll<HTMLElement>("[data-stage]")];
    const update = () => {
      frame = 0;
      const box = el.getBoundingClientRect();
      const screen = window.innerHeight;
      // Pinned below the header: from the section half on screen until just before it lets go.
      // On short laptops it is complete when the section reaches the top; on phones it follows the list.
      const p = pinned
        ? (screen * 0.45 - box.top) / (box.height - pin.offsetHeight - stop + screen * 0.33)
        : window.innerWidth >= 1024
          ? (screen * 0.75 - box.top) / (screen * 0.58)
          : (screen * 0.62 - box.top) / Math.max(1, box.height - screen * 0.1);
      const progress = Math.min(1, Math.max(0, p));
      el.style.setProperty("--p", progress.toFixed(4));
      if (tip.current && track.current) {
        tip.current.style.transform = `translate3d(${(progress * track.current.clientWidth).toFixed(1)}px, ${(heightAt(progress) * track.current.clientHeight).toFixed(1)}px, 0)`;
        tip.current.style.opacity = progress > 0 && progress < 1 ? "1" : "0";
      }
      for (const m of marks) m.toggleAttribute("data-off", progress < Number(m.dataset.stage) - 0.001 || progress === 0);
    };
    const queue = () => {
      frame ||= requestAnimationFrame(update);
    };
    measure();
    update();
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", measure);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", queue);
      window.removeEventListener("resize", measure);
    };
  }, []);

  return (
    <section ref={section} className="journey overflow-x-clip bg-white">
      <div className="journey-pin py-14 sm:py-20 lg:py-8">
        <div className="wrap" data-reveal>
          <h2 className="title-lg wrap-anywhere max-lg:mb-2"><Words text={title} /></h2>
          <div className="max-lg:sticky max-lg:top-16 max-lg:z-10 max-lg:-mx-1 max-lg:bg-white max-lg:px-1 max-lg:pt-6 max-lg:pb-5">
            <div ref={track} className="relative h-28 sm:h-40 lg:mt-8 journey-chart lg:h-52">
              <div className="absolute inset-x-0 bottom-0 h-px bg-mid" />
              <div className="journey-clip absolute -inset-y-2 inset-x-0 overflow-hidden">
                <div className="h-full py-2">
                  <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="none" className="size-full overflow-visible" aria-hidden="true">
                    <path d={shading} fill="none" stroke="var(--color-mid)" strokeWidth="1" vectorEffect="non-scaling-stroke" opacity="0.38" />
                    <path d={climb} fill="none" stroke="var(--color-mid)" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
                  </svg>
                </div>
              </div>
              {stagePoints.map(({ x, y }, i) => (
                <div key={i} data-stage={x} className="absolute bottom-0 w-px" style={{ left: `${x * 100}%`, top: `${y * 100}%` } as CSSProperties}>
                  <span className="absolute inset-y-0 left-0 w-px bg-mid" />
                  <span className="absolute -top-[7px] -left-[7px] size-[15px] rounded-full border-2 border-mid bg-white" />
                  <span className="journey-dot absolute -top-[7px] -left-[7px] size-[15px] rounded-full bg-navy" />
                </div>
              ))}
              {/* The flag from the library dome goes up at the top of the climb. */}
              <span data-stage={FLAG.x} className="absolute h-[21%] w-10" style={{ left: `${FLAG.x * 100}%`, bottom: `${(1 - FLAG.y) * 100}%` }} aria-hidden="true">
                <svg viewBox="0 0 40 62" preserveAspectRatio="xMinYMax meet" className="journey-flag h-full overflow-visible">
                  <path d="M1 1C10 -4 17 5 26 1S36 0 40 1V21C33 24 27 18 20 21S8 25 1 21z" fill="var(--color-columbia)" stroke="var(--color-navy)" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
                  <path d="M1 0V62" stroke="var(--color-navy)" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
                </svg>
              </span>
              <span ref={tip} className="absolute top-0 left-0 opacity-0" aria-hidden="true">
                <span className="absolute -top-[13px] -left-[13px] size-[26px] rounded-full border-2 border-mid" />
              </span>
            </div>
          </div>
          <ol className="lg:mt-6 lg:grid lg:grid-cols-5">
            {stages.map((s, i) => (
              <li key={i} className="grid min-w-0 grid-cols-[7.5rem_1fr] gap-x-4 border-t border-line py-5 lg:block lg:border-0 lg:py-0 lg:pr-8 lg:pl-0">
                <h3 className="title-md min-w-0 wrap-anywhere max-lg:text-xl">{s.name}</h3>
                {s.text && <p className="min-w-0 wrap-anywhere lg:mt-2">{s.text}</p>}
              </li>
            ))}
          </ol>
          {note && <p className="mt-6 max-w-[42rem] text-base wrap-anywhere text-muted lg:mt-8">{note}</p>}
        </div>
      </div>
    </section>
  );
}
