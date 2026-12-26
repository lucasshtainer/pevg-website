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
      <PageTop title="About" />
      {about.who && <Split title="Who we are" first><Prose text={about.who} className="text-xl leading-relaxed" /></Split>}
      {about.story && <Split title="Our story"><Prose text={about.story} /></Split>}
      {(about.learn.length > 0 || about.learnIntro) && (
        <Split title="What members learn">
          <Prose text={about.learnIntro} />
          <dl className="mt-8">
            {about.learn.map((t) => (
              <div key={t.id} className="grid gap-x-8 gap-y-1 border-t border-line py-6 sm:grid-cols-[2fr_3fr]">
                <dt className="title-md break-words">{t.title}</dt>
                <dd className="break-words whitespace-pre-line">{t.text}</dd>
              </div>
            ))}
          </dl>
        </Split>
      )}
      <RecruitingBanner recruiting={recruiting} />
    </>
  );
}
