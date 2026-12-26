import type { CSSProperties } from "react";
import { BoardGrid } from "@/components/public/board-grid";
import { Carousel } from "@/components/public/carousel";
import { EventCard } from "@/components/public/event-card";
import { Journey } from "@/components/public/journey";
import { Opening } from "@/components/public/opening";
import { RecruitingBanner } from "@/components/public/recruiting-banner";
import { Skyline } from "@/components/public/skyline";
import { SpeakerCard } from "@/components/public/speaker-card";
import { Button, TextLink } from "@/components/public/ui";
import { fitHeadline } from "@/lib/headline";
import { getContent, getPublicEvents, getVisibleBoard, getVisibleSpeakers } from "@/server/data";

export default async function Home() {
  const [{ home, recruiting }, { upcoming }, speakers, board] = await Promise.all([getContent(), getPublicEvents(), getVisibleSpeakers(), getVisibleBoard()]);
  const next = upcoming.slice(0, 3);
  const featured = speakers.filter((s) => s.featured);
  const fit = fitHeadline(home.headline);
  return (
    <>
      {home.openingEnabled && <Opening labels={home.cornerLabels} />}

      <section className="flex flex-col overflow-hidden md:min-h-[calc(100svh-4.5rem)]">
        <div className="wrap pt-10 pb-6 sm:pt-14">
          <div className="fit">
            <h1 id="headline" className="hero-part" style={{ "--fit": fit.wide.toFixed(3), "--fit-phone": fit.phone.toFixed(3) } as CSSProperties}>
              {fit.lines.map((line, i) => (
                <span key={i}>{line} </span>
              ))}
            </h1>
          </div>
        </div>
        <div className="hero-part mt-auto">
          <Skyline className="h-[19rem] sm:h-[24rem] md:h-[clamp(20rem,34vw,64svh)]" />
        </div>
      </section>

      {home.intro && (
        <section className="border-t border-navy/25 bg-offwhite">
          <div className="wrap grid gap-8 py-16 sm:py-24 lg:grid-cols-[2fr_1fr] lg:items-end">
            <p className="max-w-[46rem] text-[clamp(1.375rem,1.1rem+1.1vw,2rem)] leading-[1.4] break-words whitespace-pre-line text-navy">{home.intro}</p>
            <p className="lg:justify-self-end"><Button href="/about">About the club</Button></p>
          </div>
        </section>
      )}

      <Journey title={home.journeyTitle} stages={home.journeyStages} note={home.journeyNote} />

      {next.length > 0 && (
        <section className="wrap" data-reveal>
          <div className="grid gap-10 border-t border-navy/25 py-16 sm:py-24 lg:grid-cols-[1fr_2fr]">
            <div>
              <h2 className="title-lg">Next events</h2>
              <p className="mt-5"><TextLink href="/events">All events</TextLink></p>
            </div>
            <div className="min-w-0"><Carousel label="Next events" items={next.map((e) => <EventCard key={e.id} event={e} />)} titles={next.map((e) => e.title)} /></div>
          </div>
        </section>
      )}

      {featured.length > 0 && (
        <section className="bg-columbia">
          <div className="wrap grid gap-10 py-16 sm:py-24 lg:grid-cols-[2fr_1fr]" data-reveal>
            <div className="lg:order-2 lg:text-right">
              <h2 className="title-lg">Featured speakers</h2>
              <p className="mt-5 [&_a]:text-navy"><TextLink href="/speakers">All speakers</TextLink></p>
            </div>
            <div className="min-w-0"><Carousel label="Featured speakers" items={featured.map((s) => <SpeakerCard key={s.id} speaker={s} />)} titles={featured.map((s) => s.name)} /></div>
          </div>
        </section>
      )}

      {board.length > 0 && (
        <section className="wrap py-16 sm:py-24">
          <div className="mb-10 flex flex-wrap items-end justify-between gap-6">
            <h2 className="title-lg">Board</h2>
            <Button href="/board">Meet the board</Button>
          </div>
          <BoardGrid members={board.slice(0, 3)} />
        </section>
      )}

      <RecruitingBanner recruiting={recruiting} />
    </>
  );
}

export async function generateMetadata() {
  const { home } = await getContent();
  return { alternates: { canonical: "/" }, openGraph: { title: `PEVG: ${home.headline}`, url: "/" } };
}
