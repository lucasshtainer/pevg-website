import type { Content } from "@/lib/content";
import { NewTab } from "./ui";

/** People as a plain list, without photos. A name with a LinkedIn address is a link. */
export function NameList({ people, className = "" }: { people: { id: string; name: string; detail: string; linkedin: string }[]; className?: string }) {
  return (
    <ul className={`font-sans ${className}`}>
      {people.map((p) => (
        <li key={p.id} className="flex items-baseline justify-between gap-4 border-b border-line py-3">
          <span className="min-w-0 font-medium wrap-anywhere text-navy">
            {p.linkedin ? (
              <a href={p.linkedin} target="_blank" rel="noopener noreferrer" className="ink-link is-lined !text-navy hover:!text-mid">
                {p.name}<span className="sr-only"> on LinkedIn</span><NewTab />
              </a>
            ) : (
              p.name
            )}
          </span>
          {p.detail && <span className={`text-right text-base text-muted ${p.detail.length < 16 ? "shrink-0 whitespace-nowrap" : "max-w-[50%] wrap-anywhere"}`}>{p.detail}</span>}
        </li>
      ))}
    </ul>
  );
}

/** Beside the board on wide screens, under it on small ones. */
export function Founders({ title, people }: { title: string; people: Content["founders"]["people"] }) {
  return (
    <aside aria-label={title} className="min-w-0 lg:sticky lg:top-28 lg:self-start" data-reveal>
      <h2 className="title-md border-b border-navy pb-4 wrap-anywhere">{title}</h2>
      <NameList people={people.map((p) => ({ ...p, detail: [p.school, p.classYear].filter(Boolean).join(" ") }))} className="fade grid sm:grid-cols-2 sm:gap-x-8 lg:grid-cols-1" />
    </aside>
  );
}
