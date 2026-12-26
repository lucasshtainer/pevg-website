import type { Metadata } from "next";
import { RecruitingBanner } from "@/components/public/recruiting-banner";
import { PageTop, Prose, Split } from "@/components/public/ui";
import { getContent } from "@/server/data";

export const metadata: Metadata = {
  title: "About",
  description: "Who we are, how PEVG started, and what members learn about private equity and venture capital.",
  alternates: { canonical: "/about" },
};

export default async function About() {
  const { about, recruiting } = await getContent();
  return (
    <>
      <PageTop title="About" view="library" />
      {about.who && <Split title="Who we are" first><Prose text={about.who} className="text-[clamp(1.3125rem,1.2rem+0.6vw,1.625rem)] leading-[1.5]" /></Split>}
      {about.story && <Split title="Our story"><Prose text={about.story} /></Split>}
      {(about.learn.length > 0 || about.learnIntro) && (
        <Split title="What members learn">
          <Prose text={about.learnIntro} />
          <dl className="mt-8">
            {about.learn.map((t) => (
              <div key={t.id} className="grid gap-x-8 gap-y-1 border-t border-navy/25 py-7 sm:grid-cols-[2fr_3fr]">
                <dt className="title-md wrap-anywhere">{t.title}</dt>
                <dd className="wrap-anywhere whitespace-pre-line">{t.text}</dd>
              </div>
            ))}
          </dl>
        </Split>
      )}
      <RecruitingBanner recruiting={recruiting} />
    </>
  );
}
