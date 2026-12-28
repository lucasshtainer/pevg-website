import type { BoardMember } from "@/server/data";
import { Portrait } from "./portrait";
import { Email, NewTab } from "./ui";

type Member = Pick<BoardMember, "id" | "name" | "position" | "school" | "classYear" | "bio" | "linkedin" | "photoUrl"> & { email?: string };

/** Board members can have a description. The small version fits more people in a row. */
export function BoardGrid({ members, details = false, small = false }: { members: Member[]; details?: boolean; small?: boolean }) {
  return (
    <ul className={`grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 md:grid-cols-3 md:gap-x-8 md:gap-y-14 ${small ? "lg:grid-cols-4" : ""}`}>
      {members.map((m) => (
        <li key={m.id} className="person min-w-0" data-reveal>
          <div className="fade">
          <Portrait name={m.name} src={m.photoUrl} sizes="(min-width: 768px) 30vw, 48vw" focusable={!m.linkedin} />
          <h3 className="mt-4 font-sans text-lg leading-snug font-medium tracking-[-0.01em] wrap-anywhere text-navy sm:text-xl">
            {m.linkedin ? (
              <a href={m.linkedin} target="_blank" rel="noopener noreferrer" className="ink-link is-lined !text-navy hover:!text-mid">
                {m.name}<span className="sr-only"> on LinkedIn</span><NewTab />
              </a>
            ) : (
              m.name
            )}
          </h3>
          {m.position && <p className="font-sans wrap-anywhere">{m.position}</p>}
          {(m.school || m.classYear) && <p className="font-sans wrap-anywhere text-muted">{[m.school, m.classYear].filter(Boolean).join(" ")}</p>}
          {details && !small && m.bio && <p className="mt-3 text-base wrap-anywhere whitespace-pre-line">{m.bio}</p>}
          {details && m.email && (
            <p className="mt-2 font-sans text-base wrap-anywhere">
              <a href={`mailto:${m.email}`} className="ink-link py-1"><span className="sr-only">Email {m.name}: </span><Email address={m.email} /></a>
            </p>
          )}
          </div>
        </li>
      ))}
    </ul>
  );
}
