"use client";
import { useRouter } from "next/navigation";
import { type ReactNode, useRef, useState } from "react";
import type { Block, Content, OpeningStyle } from "@/lib/content";
import { parseNames } from "@/lib/names";
import { type Art, arts, type TeamKey, teams, type Tone, tones } from "@/lib/tabs";
import { newId } from "./client";
import { DeleteButton } from "./confirm";
import { Editor } from "./editor";
import { Check, Group, LongField, TextField } from "./fields";
import { buttons } from "./styles";
import { ImageField } from "./image-field";
import { ArtPicker, TonePicker } from "./pickers";
import { SortableList } from "./sortable";

export type PersonValue = {
  id?: string;
  name: string;
  bio: string;
  linkedin: string;
  photoUrl: string;
  visible: boolean;
  // team members
  team?: TeamKey;
  email?: string;
  position?: string;
  school?: string;
  classYear?: string;
  // speakers
  title?: string;
  firm?: string;
  featured?: boolean;
};

/** The Team page keeps its people in the "board" collection, with a list for each group. */
const listOf = (collection: string, team?: TeamKey) => `/admin/${collection === "board" ? `team/${team ?? "board"}` : collection}`;

function useDelete(collection: string, id: string | undefined, name: string, team?: TeamKey) {
  const router = useRouter();
  if (!id) return null;
  return (
    <DeleteButton
      path={`${collection}?id=${id}`}
      name={name}
      onDeleted={() => {
        router.push(`${listOf(collection, team)}?done=deleted`);
        router.refresh();
      }}
    />
  );
}

export function PersonForm({ kind, initial, version }: { kind: "board" | "speakers"; initial: PersonValue; version?: string }) {
  const remove = useDelete(kind, initial.id, initial.name, initial.team);
  return (
    <Editor initial={initial} path={kind} version={version} backTo={initial.id ? undefined : (v) => `${listOf(kind, v.team)}?done=${v.visible ? "added" : "hidden"}`} aside={remove}>
      {(v, set, err) => (
        <>
          <TextField label="Name" required max={80} value={v.name} onChange={(x) => set("name", x)} error={err.name} />
          {kind === "board" ? (
            <>
              <fieldset>
                <legend className="font-medium text-navy">Shown under</legend>
                <div className="mt-1.5 flex gap-6">
                  {(Object.keys(teams) as TeamKey[]).map((key) => (
                    <label key={key} className="flex min-h-11 cursor-pointer items-center gap-2.5 font-medium text-navy">
                      <input type="radio" name="team" className="size-5 accent-navy" checked={v.team === key} onChange={() => set("team", key)} />
                      {teams[key]}
                    </label>
                  ))}
                </div>
              </fieldset>
              <TextField label="Position" required={v.team === "board"} max={80} value={v.position!} onChange={(x) => set("position", x)} error={err.position} />
              <div className="grid gap-5 sm:grid-cols-2">
                <TextField label="School" max={80} hint="Such as CC, SEAS, GS or Barnard" value={v.school!} onChange={(x) => set("school", x)} error={err.school} />
                <TextField label="Class year" max={20} hint="Such as '27 or 2027" value={v.classYear!} onChange={(x) => set("classYear", x)} error={err.classYear} />
              </div>
            </>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2">
              <TextField label="Title" max={100} value={v.title!} onChange={(x) => set("title", x)} error={err.title} />
              <TextField label="Firm" max={100} value={v.firm!} onChange={(x) => set("firm", x)} error={err.firm} />
            </div>
          )}
          <ImageField label="Photo" shape="person" value={v.photoUrl} onChange={(x) => set("photoUrl", x)} error={err.photoUrl} />
          {v.team !== "analysts" && <LongField label={kind === "board" ? "Description" : "Bio"} max={kind === "board" ? 1000 : 1500} value={v.bio} onChange={(x) => set("bio", x)} error={err.bio} />}
          {kind === "board" && <TextField label="Email" type="email" hint="Anyone who visits the site can see it." value={v.email!} onChange={(x) => set("email", x)} error={err.email} />}
          <TextField label="LinkedIn" type="url" value={v.linkedin} onChange={(x) => set("linkedin", x)} error={err.linkedin} placeholder="https://www.linkedin.com/in/..." />
          <div className="space-y-2">
            <Check label="Show on the site" hint="Turn this off to hide this person without deleting them." checked={v.visible} onChange={(x) => set("visible", x)} />
            {kind === "speakers" && <Check label="Feature on the home page" checked={v.featured!} onChange={(x) => set("featured", x)} />}
          </div>
        </>
      )}
    </Editor>
  );
}

export type EventValue = {
  id?: string;
  title: string;
  startsAt: string;
  endsAt: string;
  location: string;
  description: string;
  imageUrl: string;
  rsvpUrl: string;
  published: boolean;
  speakerIds: string[];
};

export function EventForm({ initial, version, people }: { initial: EventValue; version?: string; people: { id: string; name: string; detail: string }[] }) {
  const remove = useDelete("events", initial.id, initial.title);
  return (
    <Editor initial={initial} path="events" version={version} backTo={initial.id ? undefined : (v) => `/admin/events?done=${v.published ? "added" : "draft"}`} aside={remove}>
      {(v, set, err) => (
        <>
          <TextField label="Title" required max={120} value={v.title} onChange={(x) => set("title", x)} error={err.title} />
          <div className="grid gap-5 sm:grid-cols-2">
            <TextField label="Starts" required hint="New York time" type="datetime-local" value={v.startsAt} onChange={(x) => set("startsAt", x)} error={err.startsAt} />
            <TextField label="Ends" hint="New York time" type="datetime-local" value={v.endsAt} onChange={(x) => set("endsAt", x)} error={err.endsAt} />
          </div>
          <TextField label="Location" max={160} value={v.location} onChange={(x) => set("location", x)} error={err.location} />
          <LongField label="Description" rows={7} max={5000} hint="Leave an empty line to start a new paragraph." value={v.description} onChange={(x) => set("description", x)} error={err.description} />
          <ImageField label="Image" shape="event" value={v.imageUrl} onChange={(x) => set("imageUrl", x)} error={err.imageUrl} />
          <TextField label="RSVP link" type="url" value={v.rsvpUrl} onChange={(x) => set("rsvpUrl", x)} error={err.rsvpUrl} placeholder="https://" />
          <fieldset>
            <legend className="font-medium text-navy">Speakers at this event</legend>
            {people.length ? (
              <div className="mt-2 max-h-72 overflow-y-auto border-y border-line py-2">
                {people.map((p) => (
                  <Check
                    key={p.id}
                    label={p.name}
                    hint={p.detail}
                    checked={v.speakerIds.includes(p.id)}
                    onChange={(on) => set("speakerIds", on ? [...v.speakerIds, p.id] : v.speakerIds.filter((s) => s !== p.id))}
                  />
                ))}
              </div>
            ) : (
              <p className="mt-1 text-muted">Add people under Speakers first, then link them here.</p>
            )}
            {err.speakerIds && <p role="alert" className="mt-1.5 text-sm font-medium text-danger">{err.speakerIds}</p>}
          </fieldset>
          <Check label="Published" hint="Drafts are only visible here in the admin panel." checked={v.published} onChange={(x) => set("published", x)} />
        </>
      )}
    </Editor>
  );
}

/** Keeps the keyboard in the right place when a row is added or removed. */
function useRowFocus() {
  const box = useRef<HTMLDivElement>(null);
  const rows = () => box.current?.querySelector(":scope > ol")?.children ?? [];
  return {
    box,
    focusAdded: () => requestAnimationFrame(() => [...rows()].at(-1)?.querySelector<HTMLElement>("input, textarea")?.focus()),
    focusAfterRemove: (index: number) =>
      requestAnimationFrame(() => {
        const row = [...rows()].at(Math.min(index, rows().length - 1));
        const target = row ? [...row.querySelectorAll<HTMLElement>("[data-remove]")].at(-1) : box.current?.querySelector<HTMLElement>(":scope [data-add]");
        target?.focus();
      }),
  };
}

const small = "block w-full min-w-0 rounded-sm border border-[#8593a6] bg-white px-3 py-2 text-base text-navy placeholder:text-[#64748b] aria-invalid:border-danger";

function SmallField({ label, value, max, error, onChange }: { label: string; value: string; max?: number; error?: string; onChange: (v: string) => void }) {
  return (
    <div className="min-w-0">
      <input aria-label={label} placeholder={label} value={value} maxLength={max} autoComplete="off" aria-invalid={!!error} onChange={(e) => onChange(e.target.value)} className={small} />
      {error && <p className="mt-1 text-sm font-medium text-danger">{error}</p>}
    </div>
  );
}

type Named = { id: string; name: string; linkedin: string };

/** A long list of names, with one short row for each person and a way to paste many at once. */
function NameRows<T extends Named>({ people, max, blank, errors, onChange, more }: { people: T[]; max: number; blank: () => T; errors: Record<string, string>; onChange: (people: T[]) => void; more?: (item: T, edit: (patch: Partial<T>) => void, index: number) => ReactNode }) {
  const { box, focusAdded, focusAfterRemove } = useRowFocus();
  const [pasting, setPasting] = useState(false);
  const [pasted, setPasted] = useState("");
  const [note, setNote] = useState("");

  const addPasted = () => {
    const known = new Set(people.map((p) => p.name.trim().toLowerCase()));
    const found = parseNames(pasted);
    const fresh = found.filter((p) => !known.has(p.name.toLowerCase()) && known.add(p.name.toLowerCase()));
    const added = fresh.slice(0, max - people.length);
    onChange([...people.filter((p) => p.name.trim() || p.linkedin.trim()), ...added.map((p) => ({ ...blank(), ...p }))]);
    const left = fresh.length - added.length;
    const double = found.length - fresh.length;
    setNote([`${added.length} added. Check them, then save.`, double ? `${double} already in the list.` : "", left ? `${left} did not fit. The list holds ${max}.` : ""].filter(Boolean).join(" "));
    setPasted("");
    setPasting(false);
  };

  return (
    <div ref={box}>
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-4">
        <h2 className="text-xl font-medium text-navy">Names</h2>
        <p className="text-base text-muted">{people.length === 1 ? "1 person" : `${people.length} people`}</p>
        <p className="w-full text-base text-muted">A LinkedIn link is optional. It turns the name into a link.</p>
      </div>
      {people.length > 0 && (
        <SortableList items={people} label={(p) => p.name || "Untitled person"} onChange={onChange}>
          {(p, i) => {
            const edit = (patch: Partial<T>) => onChange(people.map((x) => (x.id === p.id ? { ...x, ...patch } : x)));
            return (
              <div className="grid items-start gap-2 sm:grid-cols-[1fr_1fr_auto]">
                <SmallField label="Name" max={80} value={p.name} error={errors[`people.${i}.name`]} onChange={(name) => edit({ name } as Partial<T>)} />
                <SmallField label="LinkedIn link" value={p.linkedin} error={errors[`people.${i}.linkedin`]} onChange={(linkedin) => edit({ linkedin } as Partial<T>)} />
                <button
                  type="button"
                  data-remove
                  className={`${buttons.quiet} justify-self-start sm:order-none ${more ? "order-last" : ""}`}
                  aria-label={`Remove ${p.name || "untitled person"}`}
                  onClick={() => {
                    if ((p.name || p.linkedin) && !window.confirm(`Remove ${p.name || "this person"}? They leave the site when you save.`)) return;
                    onChange(people.filter((x) => x.id !== p.id));
                    focusAfterRemove(i);
                  }}
                >
                  Remove
                </button>
                {more?.(p, edit, i)}
              </div>
            );
          }}
        </SortableList>
      )}
      <p role="status" className="mt-3 text-sm font-medium text-muted">{note}</p>
      {pasting ? (
        <div className="mt-3 border-l-4 border-columbia pl-4">
          <LongField label="Names to add" required rows={6} max={20000} hint="Put each person on their own line. You can add a LinkedIn link after the name." value={pasted} onChange={setPasted} />
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" className={buttons.main} disabled={!pasted.trim()} onClick={addPasted}>Add these names</button>
            <button type="button" className={buttons.plain} onClick={() => setPasting(false)}>Cancel</button>
          </div>
        </div>
      ) : (
        people.length < max && (
          <div className="mt-1 flex flex-wrap gap-2">
            <button type="button" data-add className={buttons.plain} onClick={() => { onChange([...people, blank()]); setNote(""); focusAdded(); }}>Add person</button>
            <button type="button" className={buttons.plain} onClick={() => { setPasting(true); setNote(""); }}>Paste a list</button>
          </div>
        )
      )}
    </div>
  );
}

/** Add, remove and reorder a list of small items inside a form. */
function Repeater<T extends { id: string }>({
  items,
  onChange,
  blank,
  max,
  addLabel,
  noun,
  name,
  children,
}: {
  items: T[];
  onChange: (items: T[]) => void;
  blank: () => T;
  max: number;
  addLabel: string;
  noun: string;
  name: (item: T) => string;
  children: (item: T, edit: (patch: Partial<T>) => void, index: number) => ReactNode;
}) {
  const { box, focusAdded, focusAfterRemove } = useRowFocus();
  return (
    <div ref={box}>
      {items.length > 0 && (
        <SortableList items={items} label={(x) => name(x) || `Untitled ${noun}`} onChange={onChange}>
          {(item, i) => (
            <div className="space-y-4 pb-2">
              {children(item, (patch) => onChange(items.map((x) => (x.id === item.id ? { ...x, ...patch } : x))), i)}
              <button
                type="button"
                data-remove
                className="min-h-11 font-medium text-danger underline underline-offset-4"
                aria-label={`Remove ${name(item) || `untitled ${noun}`}`}
                onClick={() => {
                  if (!window.confirm(`Remove this ${noun}? It leaves the site when you save.`)) return;
                  onChange(items.filter((x) => x.id !== item.id));
                  focusAfterRemove(i);
                }}
              >
                Remove
              </button>
            </div>
          )}
        </SortableList>
      )}
      {items.length < max && (
        <button type="button" data-add className={`${buttons.plain} mt-4`} onClick={() => { onChange([...items, blank()]); focusAdded(); }}>
          {addLabel}
        </button>
      )}
    </div>
  );
}

const openings: [OpeningStyle, string, string][] = [
  ["chart", "Climbing chart", "The logo, face on. Scrolling draws a chart line that climbs, then the screen splits along it."],
  ["zoom", "Expanding logo", "The logo, face on. Scrolling expands it outward until the page opens through the eye."],
  ["scatter", "Scatter", "A blue screen. On the first click or scroll, the logo breaks into dots that draw the page."],
  ["logo", "Logo strips", "Strips of the logo slide together, then the logo moves into the menu. It plays by itself."],
  ["paint", "Paintbrush", "A small brush stands in the logo. Scrolling stirs it, and the logo swirls out into the headline and the drawing."],
];
const corners = ["Top left", "Top right", "Bottom left", "Bottom right"];

export function HomeForm({ initial, version }: { initial: Content["home"]; version?: string }) {
  return (
    <Editor initial={initial} path="settings/home" version={version}>
      {(v, set, err) => (
        <>
          <TextField label="Headline" required max={90} hint="It resizes to fill the page. Short headlines look largest." value={v.headline} onChange={(x) => set("headline", x)} error={err.headline} />
          <LongField label="Introduction" max={600} value={v.intro} onChange={(x) => set("intro", x)} error={err.intro} />
          <Group title="Opening animation" hint="What a visitor sees once per visit, before the home page.">
            <Check label="Play the opening animation" checked={v.openingEnabled} onChange={(x) => set("openingEnabled", x)} />
            <fieldset>
              <legend className="font-medium text-navy">Which one</legend>
              <div className="mt-1 divide-y divide-line border-y border-line">
                {openings.map(([key, name, about]) => (
                  <div key={key} className="flex flex-wrap items-center justify-between gap-x-4 py-2">
                    <label className="flex min-w-0 flex-1 basis-64 cursor-pointer items-start gap-3 py-1">
                      <input type="radio" name="opening" className="mt-0.5 size-5 shrink-0 accent-navy" checked={v.openingStyle === key} onChange={() => set("openingStyle", key)} />
                      <span><span className="font-medium text-navy">{name}</span><span className="block text-sm text-muted">{about}</span></span>
                    </label>
                    <a href={`/?opening=${key}`} target="_blank" rel="noopener" className="py-2 font-medium text-mid underline underline-offset-4 hover:no-underline" aria-label={`Try the opening: ${name}`}>Try it</a>
                  </div>
                ))}
              </div>
            </fieldset>
            {v.openingStyle === "scatter" && <div className="grid gap-5 sm:grid-cols-2">
              {v.cornerLabels.map((text, i) => (
                <TextField
                  key={corners[i]}
                  label={corners[i]!}
                  max={40}
                  value={text}
                  onChange={(x) => set("cornerLabels", v.cornerLabels.map((l, j) => (j === i ? x : l)))}
                  error={err[`cornerLabels.${i}`]}
                />
              ))}
            </div>}
          </Group>
          <Group title="Member journey" hint="A member's path through the club, drawn as visitors scroll. It always has five stages.">
            <TextField label="Heading" required max={80} value={v.journeyTitle} onChange={(x) => set("journeyTitle", x)} error={err.journeyTitle} />
            {v.journeyStages.map((stage, i) => {
              const edit = (patch: Partial<typeof stage>) => set("journeyStages", v.journeyStages.map((s, j) => (j === i ? { ...s, ...patch } : s)));
              return (
                <div key={i} className="grid gap-5 sm:grid-cols-[10rem_1fr]">
                  <TextField label={`Stage ${i + 1}`} required max={20} value={stage.name} onChange={(name) => edit({ name })} error={err[`journeyStages.${i}.name`]} />
                  <TextField label="One sentence" max={200} value={stage.text} onChange={(text) => edit({ text })} error={err[`journeyStages.${i}.text`]} />
                </div>
              );
            })}
            <TextField label="Note under the line" max={200} value={v.journeyNote} onChange={(x) => set("journeyNote", x)} error={err.journeyNote} />
          </Group>
        </>
      )}
    </Editor>
  );
}

export function AboutForm({ initial, version }: { initial: Content["about"]; version?: string }) {
  return (
    <Editor initial={initial} path="settings/about" version={version}>
      {(v, set, err) => (
        <>
          <LongField label="Who we are" rows={7} max={3000} hint="Leave an empty line to start a new paragraph." value={v.who} onChange={(x) => set("who", x)} error={err.who} />
          <LongField label="Our story" rows={7} max={3000} value={v.story} onChange={(x) => set("story", x)} error={err.story} />
          <Group title="What members learn">
            <LongField label="Introduction" rows={3} max={600} value={v.learnIntro} onChange={(x) => set("learnIntro", x)} error={err.learnIntro} />
            <Repeater items={v.learn} onChange={(x) => set("learn", x)} blank={() => ({ id: newId(), title: "", text: "" })} max={12} addLabel="Add topic" noun="topic" name={(x) => x.title}>
              {(item, edit, i) => (
                <>
                  <TextField label="Topic" required max={80} value={item.title} onChange={(title) => edit({ title })} error={err[`learn.${i}.title`]} />
                  <LongField label="Text" rows={2} max={400} value={item.text} onChange={(text) => edit({ text })} error={err[`learn.${i}.text`]} />
                </>
              )}
            </Repeater>
          </Group>
        </>
      )}
    </Editor>
  );
}

export function RecruitingForm({ initial, version }: { initial: Content["recruiting"]; version?: string }) {
  return (
    <Editor initial={initial} path="settings/recruiting" version={version}>
      {(v, set, err) => (
        <>
          <Check label="Recruiting is open" hint="The Apply button shows only when this is on and there is an application link." checked={v.open} onChange={(x) => set("open", x)} />
          <TextField label="Application link" type="url" hint="The outside form where people apply." value={v.applyUrl} onChange={(x) => set("applyUrl", x)} error={err.applyUrl} placeholder="https://" />
          {v.open && !v.applyUrl && <p className="text-sm font-medium text-danger">Add an application link, or visitors will have no way to apply.</p>}
          <LongField label="Introduction" max={1000} value={v.intro} onChange={(x) => set("intro", x)} error={err.intro} />
          <LongField label="Weekly time commitment" rows={3} max={600} value={v.timeCommitment} onChange={(x) => set("timeCommitment", x)} error={err.timeCommitment} />
          <Group title="Timeline">
            <Repeater items={v.timeline} onChange={(x) => set("timeline", x)} blank={() => ({ id: newId(), title: "", date: "", text: "" })} max={12} addLabel="Add step" noun="step" name={(x) => x.title}>
              {(item, edit, i) => (
                <>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <TextField label="Step" required max={80} value={item.title} onChange={(title) => edit({ title })} error={err[`timeline.${i}.title`]} />
                    <TextField label="Date" max={60} value={item.date} onChange={(date) => edit({ date })} error={err[`timeline.${i}.date`]} />
                  </div>
                  <LongField label="Details" rows={2} max={400} value={item.text} onChange={(text) => edit({ text })} error={err[`timeline.${i}.text`]} />
                </>
              )}
            </Repeater>
          </Group>
          <Group title="Questions and answers">
            <Repeater items={v.faqs} onChange={(x) => set("faqs", x)} blank={() => ({ id: newId(), question: "", answer: "" })} max={30} addLabel="Add question" noun="question" name={(x) => x.question}>
              {(item, edit, i) => (
                <>
                  <TextField label="Question" required max={200} value={item.question} onChange={(question) => edit({ question })} error={err[`faqs.${i}.question`]} />
                  <LongField label="Answer" required rows={3} max={1500} value={item.answer} onChange={(answer) => edit({ answer })} error={err[`faqs.${i}.answer`]} />
                </>
              )}
            </Repeater>
          </Group>
        </>
      )}
    </Editor>
  );
}

export function ContactForm({ initial, version }: { initial: Content["contact"]; version?: string }) {
  return (
    <Editor initial={initial} path="settings/contact" version={version}>
      {(v, set, err) => (
        <>
          <p className="text-muted">Anything you leave empty is hidden on the site. The email address and social links also show in the footer.</p>
          <TextField label="Email" type="email" value={v.email} onChange={(x) => set("email", x)} error={err.email} />
          <LongField label="Address" rows={3} max={300} value={v.address} onChange={(x) => set("address", x)} error={err.address} />
          <TextField label="Instagram" type="url" value={v.instagram} onChange={(x) => set("instagram", x)} error={err.instagram} placeholder="https://www.instagram.com/..." />
          <TextField label="LinkedIn" type="url" value={v.linkedin} onChange={(x) => set("linkedin", x)} error={err.linkedin} placeholder="https://www.linkedin.com/company/..." />
        </>
      )}
    </Editor>
  );
}

/** The footer's text is saved together with the contact details. */
export function FooterForm({ initial, version }: { initial: Content["contact"]; version?: string }) {
  return (
    <Editor initial={initial} path="settings/contact" version={version}>
      {(v, set, err) => (
        <LongField label="Disclaimer" hint="Shown at the bottom of every page. The email address and social links there come from Contact." max={800} value={v.disclaimer} onChange={(x) => set("disclaimer", x)} error={err.disclaimer} />
      )}
    </Editor>
  );
}

export function FoundersForm({ initial, version, hidden }: { initial: Content["founders"]; version?: string; hidden: boolean }) {
  return (
    <Editor initial={initial} path="settings/founders" version={version} part={{ id: "founders", hidden }}>
      {(v, set, err) => (
        <>
          <p className="text-muted">A list of names beside the board, without photos.</p>
          <TextField label="Heading" required max={60} value={v.title} onChange={(x) => set("title", x)} error={err.title} />
          <NameRows
            people={v.people}
            onChange={(x) => set("people", x)}
            blank={() => ({ id: newId(), name: "", school: "", classYear: "", linkedin: "", visible: true })}
            max={60}
            errors={err}
            more={(p, edit, i) => (
              <>
                <SmallField label="School, such as CC" max={80} value={p.school} error={err[`people.${i}.school`]} onChange={(school) => edit({ school })} />
                <SmallField label="Class year" max={20} value={p.classYear} error={err[`people.${i}.classYear`]} onChange={(classYear) => edit({ classYear })} />
                <Check label="Show" checked={p.visible} onChange={(visible) => edit({ visible })} />
              </>
            )}
          />
        </>
      )}
    </Editor>
  );
}

export function OperatingForm({ initial, version, hidden }: { initial: Content["operating"]; version?: string; hidden: boolean }) {
  return (
    <Editor initial={initial} path="settings/operating" version={version} part={{ id: "operating", hidden }}>
      {(v, set, err) => (
        <>
          <p className="text-muted">People who come to meetings but are not members of the club. Shown beside the board, below the founding members.</p>
          <TextField label="Heading" required max={60} value={v.title} onChange={(x) => set("title", x)} error={err.title} />
          <NameRows people={v.people} onChange={(x) => set("people", x)} blank={() => ({ id: newId(), name: "", linkedin: "" })} max={200} errors={err} />
        </>
      )}
    </Editor>
  );
}

export type TabValue = { id?: string; label: string; heading: string; tone: Tone; art: Art; imageUrl: string; visible: boolean; blocks: Block[] };

export function TabForm({ initial, version, custom }: { initial: TabValue; version?: string; custom: boolean }) {
  const remove = useDelete("tabs", custom ? initial.id : undefined, initial.label);
  return (
    <Editor initial={initial} path="tabs" version={version} backTo={initial.id ? undefined : (v) => `/admin/tabs?done=${v.visible ? "added" : "hidden"}`} aside={remove}>
      {(v, set, err) => (
        <>
          <div className="grid gap-5 sm:grid-cols-2">
            <TextField label="Menu name" required max={24} hint="Short names fit best." value={v.label} onChange={(x) => set("label", x)} error={err.label} />
            <TextField label="Page title" max={60} hint="Leave empty to use the menu name." value={v.heading} onChange={(x) => set("heading", x)} error={err.heading} />
          </div>
          <Check label="Show on the site" hint="When this is off, the tab leaves the menu and its page cannot be opened. Nothing is deleted." checked={v.visible} onChange={(x) => set("visible", x)} />
          <Group title="Top of the page" hint="The colored band with the page title.">
            <TonePicker legend="Color" options={tones} value={v.tone} onChange={(x) => set("tone", x)} />
            <ArtPicker legend="Drawing" options={arts} value={v.art} onChange={(x) => set("art", x)} />
            <ImageField label="Your own picture" hint="Replaces the drawing. Remove it to bring the drawing back." shape="event" value={v.imageUrl} onChange={(x) => set("imageUrl", x)} error={err.imageUrl} />
          </Group>
          {custom && (
            <Group title="Sections" hint="Everything on this page below the title. A section can have text, a picture, a list of people, or all three.">
              <Repeater items={v.blocks} onChange={(x) => set("blocks", x)} blank={() => ({ id: newId(), title: "", text: "", imageUrl: "", people: [] })} max={12} addLabel="Add section" noun="section" name={(x) => x.title}>
                {(b, edit, i) => (
                  <>
                    <TextField label="Section heading" max={80} value={b.title} onChange={(title) => edit({ title })} error={err[`blocks.${i}.title`]} />
                    <LongField label="Text" rows={5} max={5000} hint="Leave an empty line to start a new paragraph." value={b.text} onChange={(text) => edit({ text })} error={err[`blocks.${i}.text`]} />
                    <ImageField label="Picture" shape="event" value={b.imageUrl} onChange={(imageUrl) => edit({ imageUrl })} error={err[`blocks.${i}.imageUrl`]} />
                    <div>
                      <p className="font-medium text-navy">People <span className="font-normal text-muted">(optional)</span></p>
                      <p className="mt-0.5 mb-3 text-sm text-muted">Without any photos, they show as a simple list of names.</p>
                      <Repeater items={b.people} onChange={(people) => edit({ people })} blank={() => ({ id: newId(), name: "", detail: "", linkedin: "", photoUrl: "" })} max={40} addLabel="Add person" noun="person" name={(x) => x.name}>
                        {(p, editPerson, j) => (
                          <>
                            <TextField label="Name" required max={80} value={p.name} onChange={(name) => editPerson({ name })} error={err[`blocks.${i}.people.${j}.name`]} />
                            <TextField label="Detail" max={120} hint="Such as President, CC '27" value={p.detail} onChange={(detail) => editPerson({ detail })} error={err[`blocks.${i}.people.${j}.detail`]} />
                            <TextField label="LinkedIn" type="url" value={p.linkedin} onChange={(linkedin) => editPerson({ linkedin })} error={err[`blocks.${i}.people.${j}.linkedin`]} placeholder="https://www.linkedin.com/in/..." />
                            <ImageField label="Photo" shape="person" value={p.photoUrl} onChange={(photoUrl) => editPerson({ photoUrl })} error={err[`blocks.${i}.people.${j}.photoUrl`]} />
                          </>
                        )}
                      </Repeater>
                    </div>
                  </>
                )}
              </Repeater>
            </Group>
          )}
        </>
      )}
    </Editor>
  );
}
