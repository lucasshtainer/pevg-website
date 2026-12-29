import type { CSSProperties } from "react";
import { BoardGrid } from "@/components/public/board-grid";
import { Carousel } from "@/components/public/carousel";
import { ChartOpening } from "@/components/public/chart-opening";
import { EventCard } from "@/components/public/event-card";
import { InkText } from "@/components/public/ink-text";
import { Journey } from "@/components/public/journey";
import { LogoOpening } from "@/components/public/logo-opening";
import { Opening } from "@/components/public/opening";
import { PaintOpening } from "@/components/public/paint-opening";
import { RecruitingBanner } from "@/components/public/recruiting-banner";
import { Skyline } from "@/components/public/skyline";
import { SpeakerCard } from "@/components/public/speaker-card";
import { Button, TextLink } from "@/components/public/ui";
import { ZoomOpening } from "@/components/public/zoom-opening";
import { Words } from "@/components/public/words";
import { openingStyles } from "@/lib/content";
import { fitHeadline } from "@/lib/headline";
import { getContent, getOpenTab, getPublicEvents, getVisibleTeam, getVisibleSpeakers } from "@/server/data";

export default async function Home({ searchParams }: { searchParams: Promise<{ opening?: string | string[] }> }) {
  const { opening: asked } = await searchParams;
  const [{ home, recruiting }, { upcoming }, speakers, board] = await Promise.all([getContent(), getPublicEvents(), getVisibleSpeakers(), getVisibleTeam("board")]);
  const [aboutOpen, recruitingOpen, team] = await Promise.all([getOpenTab("about"), getOpenTab("recruiting"), getOpenTab("board")]);
  const next = upcoming.slice(0, 3);
  const featured = speakers.filter((s) => s.featured);
  const fit = fitHeadline(home.headline);
  // The address can ask for one opening, to try it before choosing it in the admin.
  const opening = openingStyles.find((s) => s === asked) ?? (home.openingEnabled ? home.openingStyle : null);
  return (
    <>
      {opening === "scatter" && <Opening labels={home.cornerLabels} />}
      {opening === "logo" && <LogoOpening />}
      {opening === "chart" && <ChartOpening />}
      {opening === "zoom" && <ZoomOpening />}
      {opening === "paint" && <PaintOpening />}

      <section className="overflow-hidden">
        <div className="wrap pt-10 sm:pt-14">
          <div className="fit">
            <h1 id="headline" className="hero-part" style={{ "--fit": fit.wide.toFixed(3), "--fit-phone": fit.phone.toFixed(3) } as CSSProperties}>
              {fit.lines.map((line, i) => (
                <span key={i} className="line"><Words text={line} load from={i * 3} /> </span>
              ))}
            </h1>
          </div>
        </div>
        <div className="hero-part">
          <Skyline className="h-[19rem] sm:h-[24rem] md:h-[clamp(20rem,34vw,64svh)]" />
        </div>
      </section>

      {home.intro && (
        <section className="border-t border-navy bg-offwhite">
          <div className="wrap py-20 sm:py-32">
            <InkText text={home.intro} className={`max-w-[62rem] wrap-anywhere whitespace-pre-line text-navy ${home.intro.length > 320 ? "text-[clamp(1.5rem,1.2rem+1.2vw,2.25rem)] leading-[1.38]" : "text-[clamp(1.75rem,1.2rem+2.3vw,3.25rem)] leading-[1.22] tracking-[-0.015em]"}`} />
            {aboutOpen && <p className="mt-10 sm:mt-14"><Button href="/about">About the club</Button></p>}
          </div>
        </section>
      )}

      <Journey title={home.journeyTitle} stages={home.journeyStages} note={home.journeyNote} />

      {next.length > 0 && (
        <section className="wrap overflow-x-clip" data-reveal>
          <span className="rule" />
          <div className="grid gap-x-10 gap-y-8 py-16 sm:py-28 lg:grid-cols-[1fr_2fr]">
            <div>
              <h2 className="title-lg"><Words text="Next events" /></h2>
              <p className="mt-5"><TextLink href="/events">All events</TextLink></p>
            </div>
            <div className="fade min-w-0"><Carousel label="Next events" items={next.map((e) => <EventCard key={e.id} event={e} />)} titles={next.map((e) => e.title)} /></div>
          </div>
        </section>
      )}

      {featured.length > 0 && (
        <section className="overflow-x-clip bg-columbia">
          <div className="wrap grid gap-x-10 gap-y-8 py-16 sm:py-28 lg:grid-cols-[2fr_1fr]" data-reveal>
            <div className="lg:order-2 lg:text-right">
              <h2 className="title-lg"><Words text="Featured speakers" /></h2>
              <p className="mt-5 [&_a]:text-navy"><TextLink href="/speakers">All speakers</TextLink></p>
            </div>
            <div className="fade min-w-0"><Carousel label="Featured speakers" items={featured.map((s) => <SpeakerCard key={s.id} speaker={s} />)} titles={featured.map((s) => s.name)} /></div>
          </div>
        </section>
      )}

      {team && board.length > 0 && (
        <section className="wrap py-16 sm:py-28">
          <div data-reveal className="mb-10 sm:mb-14 flex flex-wrap items-end justify-between gap-6">
            <h2 className="title-lg"><Words text={team.label} /></h2>
            <Button href={`/${team.slug}`}>Meet the team</Button>
          </div>
          <BoardGrid members={board.slice(0, 3)} />
        </section>
      )}

      {recruitingOpen && <RecruitingBanner recruiting={recruiting} />}
    </>
  );
}

export async function generateMetadata() {
  const { home } = await getContent();
  return { alternates: { canonical: "/" }, openGraph: { title: `PEVG: ${home.headline}`, url: "/", images: ["/opengraph-image.png"] } };
}
