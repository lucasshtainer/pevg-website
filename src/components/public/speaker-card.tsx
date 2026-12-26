import Link from "next/link";
import type { Speaker } from "@/server/data";
import { Portrait } from "./portrait";

export const role = (s: { title: string; firm: string }) => [s.title, s.firm].filter(Boolean).join(", ");

const clip = (text: string, max = 260) => (text.length > max ? `${text.slice(0, max).replace(/\s+\S*$/, "")}…` : text);

/** Used in the home page carousel. */
export function SpeakerCard({ speaker }: { speaker: Speaker }) {
  return (
    <article className="person grid w-full grid-cols-[minmax(7rem,2fr)_3fr] border border-navy/25 bg-white">
      <Portrait name={speaker.name} src={speaker.photoUrl} sizes="(min-width: 1024px) 18rem, 40vw" className={speaker.photoUrl ? "h-full" : "h-full !bg-navy !text-columbia"} />
      <div className="flex min-w-0 flex-col p-5 sm:p-8">
        <h3 className="title-md break-words">{speaker.name}</h3>
        {role(speaker) && <p className="mt-1 break-words text-muted">{role(speaker)}</p>}
        {speaker.bio && <p className="mt-4 break-words max-sm:hidden">{clip(speaker.bio)}</p>}
        <p className="mt-auto pt-5">
          <Link href={`/speakers#s-${speaker.id}`} draggable={false} className="ink-link py-1">
            Read more<span className="sr-only"> about {speaker.name}</span>
          </Link>
        </p>
      </div>
    </article>
  );
}
