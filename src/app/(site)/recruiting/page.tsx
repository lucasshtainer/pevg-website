import type { Metadata } from "next";
import { Button, PageTop, Prose, Split } from "@/components/public/ui";
import { getContent } from "@/server/data";

export const metadata: Metadata = {
  title: "Recruiting",
  description: "How to join PEVG: timeline, weekly time commitment and common questions.",
  alternates: { canonical: "/recruiting" },
};

export default async function Recruiting() {
  const { recruiting: r } = await getContent();
  return (
    <>
      <PageTop title="Recruiting" view="walk" />
      <section className="on-navy bg-navy text-white">
        <div className="wrap flex flex-wrap items-center justify-between gap-x-10 gap-y-6 py-8 sm:py-10">
          <p className="font-sans text-[clamp(1.375rem,1.2rem+0.9vw,2rem)] leading-tight font-medium tracking-[-0.02em]">
            {r.open ? "Applications are open." : "Applications are closed right now."}
          </p>
          {r.open && r.applyUrl && <Button href={r.applyUrl} tone="white">Apply</Button>}
        </div>
      </section>
      {r.intro && <Split title="Joining PEVG" first><Prose text={r.intro} className="text-[clamp(1.3125rem,1.2rem+0.6vw,1.625rem)] leading-[1.5]" /></Split>}
      {r.timeline.length > 0 && (
        <Split title="Timeline">
          <ol className="relative">
            <span className="absolute top-3 bottom-3 left-[7px] w-px bg-mid" aria-hidden="true" />
            {r.timeline.map((t) => (
              <li key={t.id} className="relative grid gap-x-8 pb-9 pl-10 last:pb-0 sm:grid-cols-[2fr_3fr]">
                <span className="absolute top-2 left-0 size-[15px] rounded-full border-2 border-mid bg-white" aria-hidden="true" />
                <div className="min-w-0">
                  <h3 className="title-md wrap-anywhere">{t.title}</h3>
                  {t.date && <p className="mt-1 font-sans font-medium wrap-anywhere text-mid">{t.date}</p>}
                </div>
                {t.text && <p className="min-w-0 wrap-anywhere whitespace-pre-line max-sm:mt-2">{t.text}</p>}
              </li>
            ))}
          </ol>
        </Split>
      )}
      {r.timeCommitment && <Split title="Weekly time commitment"><Prose text={r.timeCommitment} /></Split>}
      {r.faqs.length > 0 && (
        <Split title="Questions">
          <div className="border-b border-navy/25">
            {r.faqs.map((f) => (
              <details key={f.id} className="faq border-t border-navy/25">
                <summary className="flex cursor-pointer list-none items-start justify-between gap-6 py-6">
                  <h3 className="title-md min-w-0 wrap-anywhere">{f.question}</h3>
                  <svg width="20" height="20" viewBox="0 0 20 20" stroke="currentColor" strokeWidth="1.5" aria-hidden="true" className="plus mt-1.5 shrink-0 text-navy"><path d="M10 2v16M2 10h16" /></svg>
                </summary>
                <Prose text={f.answer} className="pb-7" />
              </details>
            ))}
          </div>
        </Split>
      )}
    </>
  );
}
