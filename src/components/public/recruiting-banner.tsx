import type { Content } from "@/lib/content";
import { Lines } from "./lines";
import { Button } from "./ui";
import { Words } from "./words";

export function RecruitingBanner({ recruiting }: { recruiting: Content["recruiting"] }) {
  const canApply = recruiting.open && recruiting.applyUrl;
  return (
    <section className="on-navy relative isolate overflow-hidden border-b border-columbia/30 bg-navy" data-reveal>
      <Lines className="-z-10" />
      <div className="wrap flex min-h-[36rem] flex-col py-16 sm:min-h-[40rem] sm:py-24">
        <h2 className="max-w-[11ch] font-sans text-[clamp(3rem,1.6rem+6vw,7.5rem)] leading-[0.94] font-medium tracking-[-0.045em] text-white">
          <Words text={recruiting.open ? "Recruiting is open" : "Recruiting is closed for now"} />
        </h2>
        <div className="fade">
          <p className="mt-6 max-w-[27rem] text-lg text-columbia">
            {recruiting.open ? "See the timeline and what we ask of members, then apply." : "See how it works, so you are ready when it opens."}
          </p>
          <div className="mt-8 flex flex-wrap gap-4">
            {canApply && <Button href={recruiting.applyUrl} tone="white">Apply</Button>}
            <Button href="/recruiting" tone={canApply ? "mid" : "white"}>How recruiting works</Button>
          </div>
        </div>
      </div>
    </section>
  );
}
