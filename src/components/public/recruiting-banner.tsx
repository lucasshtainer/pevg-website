import type { Content } from "@/lib/content";
import { Button } from "./ui";

export function RecruitingBanner({ recruiting }: { recruiting: Content["recruiting"] }) {
  const canApply = recruiting.open && recruiting.applyUrl;
  return (
    <section className="on-navy bg-navy">
      <div className="wrap flex flex-col gap-8 py-16 sm:py-24 md:flex-row md:items-end md:justify-between">
        <div>
          <h2 className="font-sans text-[clamp(2.25rem,1.4rem+3.4vw,4.5rem)] leading-none font-medium tracking-[-0.04em] text-white">
            {recruiting.open ? "Recruiting is open" : "Recruiting is closed for now"}
          </h2>
          <p className="mt-4 max-w-[36rem] text-lg text-columbia">
            {recruiting.open ? "See the timeline and what we ask of members, then apply." : "See how it works, so you are ready when it opens."}
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-4">
          {canApply && <Button href={recruiting.applyUrl} tone="white">Apply</Button>}
          <Button href="/recruiting" tone="white">How recruiting works</Button>
        </div>
      </div>
    </section>
  );
}
