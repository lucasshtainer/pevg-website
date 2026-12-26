import type { Metadata } from "next";
import { Portrait } from "@/components/public/portrait";
import { role } from "@/components/public/speaker-card";
import { PageTop, Prose, TextLink } from "@/components/public/ui";
import { Words } from "@/components/public/words";
import { shortDate } from "@/lib/time";
import { getPublicEvents, getVisibleSpeakers } from "@/server/data";

export const metadata: Metadata = {
  title: "Speakers",
  description: "People who have spoken, or will speak, at PEVG events.",
  alternates: { canonical: "/speakers" },
};

export default async function Speakers() {
  const [speakers, { all }] = await Promise.all([getVisibleSpeakers(), getPublicEvents()]);
  return (
    <>
      <PageTop title="Speakers" view="midtown" />
      <div className="wrap py-6 sm:py-10">
        {!speakers.length && <p className="py-10">Speakers will be listed here soon.</p>}
        {speakers.map((s, i) => {
          const events = all.filter((e) => e.speakers.some((x) => x.id === s.id));
          return (
            <article key={s.id} id={`s-${s.id}`} data-reveal className={`person grid gap-x-12 gap-y-6 py-10 sm:grid-cols-[15rem_1fr] sm:py-16 lg:grid-cols-[1fr_2fr]`}>
              {i > 0 && <span className="rule col-span-full -mt-10 mb-4 sm:-mt-16 sm:mb-10" />}
              <Portrait name={s.name} src={s.photoUrl} sizes="(min-width: 1024px) 22rem, (min-width: 640px) 15rem, 70vw" focusable={!s.linkedin && !events.length} className="fade w-full max-sm:max-w-60 lg:max-w-88" />
              <div className="min-w-0">
                <h2 className="title-lg wrap-anywhere"><Words text={s.name} /></h2>
                {role(s) && <p className="mt-2 font-sans text-lg wrap-anywhere text-muted">{role(s)}</p>}
                <Prose text={s.bio} className="mt-6" />
                {events.length > 0 && (
                  <ul className="mt-6">
                    {events.map((e) => (
                      <li key={e.id}>
                        <TextLink href={`/events/${e.slug}`}>{e.title}</TextLink> <span className="text-muted">{shortDate(e.startsAt)}</span>
                      </li>
                    ))}
                  </ul>
                )}
                {s.linkedin && <p className="mt-4"><TextLink href={s.linkedin}>LinkedIn<span className="sr-only"> profile of {s.name}</span></TextLink></p>}
              </div>
            </article>
          );
        })}
      </div>
    </>
  );
}
