import type { BoardMember } from "@/server/data";
import { Portrait } from "./portrait";
import { NewTab } from "./ui";

/** Names are h2 on the Board page and h3 under a section heading. */
export function BoardGrid({ members, bios = false }: { members: BoardMember[]; bios?: boolean }) {
  const Name = bios ? "h2" : "h3";
  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 md:grid-cols-3 md:gap-x-8 md:gap-y-14">
      {members.map((m) => (
        <li key={m.id} className="person min-w-0" data-reveal>
          <div className="fade">
          <Portrait name={m.name} src={m.photoUrl} sizes="(min-width: 768px) 30vw, 48vw" focusable={!m.linkedin} />
          <Name className="mt-4 font-sans text-lg leading-snug font-medium tracking-[-0.01em] wrap-anywhere text-navy sm:text-xl">
            {m.linkedin ? (
              <a href={m.linkedin} target="_blank" rel="noopener noreferrer" className="ink-link is-lined !text-navy hover:!text-mid">
                {m.name}<span className="sr-only"> on LinkedIn</span><NewTab />
              </a>
            ) : (
              m.name
            )}
          </Name>
          <p className="font-sans wrap-anywhere">{m.position}</p>
          {(m.school || m.classYear) && <p className="font-sans wrap-anywhere text-muted">{[m.school, m.classYear].filter(Boolean).join(" ")}</p>}
          {bios && m.bio && <p className="mt-3 text-base wrap-anywhere whitespace-pre-line">{m.bio}</p>}
          </div>
        </li>
      ))}
    </ul>
  );
}
