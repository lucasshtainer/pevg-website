"use client";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import type { Content } from "@/lib/content";
import { newId } from "./client";
import { DeleteButton } from "./confirm";
import { Editor } from "./editor";
import { buttons, Check, Group, LongField, TextField } from "./fields";
import { ImageField } from "./image-field";
import { SortableList } from "./sortable";

export type PersonValue = {
  id?: string;
  name: string;
  bio: string;
  linkedin: string;
  photoUrl: string;
  visible: boolean;
  // board members
  position?: string;
  school?: string;
  classYear?: string;
  // speakers
  title?: string;
  firm?: string;
  featured?: boolean;
};

function useDelete(collection: string, id: string | undefined, name: string) {
  const router = useRouter();
  if (!id) return null;
  return (
    <DeleteButton
      path={`${collection}?id=${id}`}
      name={name}
      onDeleted={() => {
        router.push(`/admin/${collection}?done=deleted`);
        router.refresh();
      }}
    />
  );
}

export function PersonForm({ kind, initial, version }: { kind: "board" | "speakers"; initial: PersonValue; version?: string }) {
  const remove = useDelete(kind, initial.id, initial.name);
  return (
    <Editor initial={initial} path={kind} version={version} imageKey="photoUrl" backTo={initial.id ? undefined : () => `/admin/${kind}?done=added`} aside={remove}>
      {(v, set, err) => (
        <>
          <TextField label="Name" required max={80} value={v.name} onChange={(x) => set("name", x)} error={err.name} />
          {kind === "board" ? (
            <>
              <TextField label="Position" required max={80} value={v.position!} onChange={(x) => set("position", x)} error={err.position} />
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
          <LongField label="Bio" max={kind === "board" ? 600 : 1500} value={v.bio} onChange={(x) => set("bio", x)} error={err.bio} />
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
    <Editor initial={initial} path="events" version={version} imageKey="imageUrl" backTo={initial.id ? undefined : (v) => `/admin/events?done=${v.published ? "added" : "draft"}`} aside={remove}>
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
  return (
    <div>
      {items.length > 0 && (
        <SortableList items={items} label={(x) => name(x) || `Untitled ${noun}`} onChange={onChange}>
          {(item, i) => (
            <div className="space-y-4 pb-2">
              {children(item, (patch) => onChange(items.map((x) => (x.id === item.id ? { ...x, ...patch } : x))), i)}
              <button
                type="button"
                className="min-h-11 font-medium text-danger underline underline-offset-4"
                aria-label={`Remove ${name(item) || `untitled ${noun}`}`}
                onClick={() => {
                  if (window.confirm(`Remove this ${noun}? It leaves the site when you save.`)) onChange(items.filter((x) => x.id !== item.id));
                }}
              >
                Remove
              </button>
            </div>
          )}
        </SortableList>
      )}
      {items.length < max && (
        <button type="button" className={`${buttons.plain} mt-4`} onClick={() => onChange([...items, blank()])}>
          {addLabel}
        </button>
      )}
    </div>
  );
}

const corners = ["Top left", "Top right", "Bottom left", "Bottom right"];

export function HomeForm({ initial, version }: { initial: Content["home"]; version?: string }) {
  return (
    <Editor initial={initial} path="settings/home" version={version}>
      {(v, set, err) => (
        <>
          <TextField label="Headline" required max={90} hint="It resizes to fill the page. Short headlines look largest." value={v.headline} onChange={(x) => set("headline", x)} error={err.headline} />
          <LongField label="Introduction" max={600} value={v.intro} onChange={(x) => set("intro", x)} error={err.intro} />
          <Group title="Opening animation" hint="The blue screen a visitor sees once per visit, before the home page.">
            <Check label="Play the opening animation" checked={v.openingEnabled} onChange={(x) => set("openingEnabled", x)} />
            <div className="grid gap-5 sm:grid-cols-2">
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
            </div>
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
          <p className="text-muted">Anything you leave empty is hidden on the site.</p>
          <TextField label="Email" type="email" value={v.email} onChange={(x) => set("email", x)} error={err.email} />
          <LongField label="Address" rows={3} max={300} value={v.address} onChange={(x) => set("address", x)} error={err.address} />
          <TextField label="Instagram" type="url" value={v.instagram} onChange={(x) => set("instagram", x)} error={err.instagram} placeholder="https://www.instagram.com/..." />
          <TextField label="LinkedIn" type="url" value={v.linkedin} onChange={(x) => set("linkedin", x)} error={err.linkedin} placeholder="https://www.linkedin.com/company/..." />
          <LongField label="Disclaimer" hint="Shown at the bottom of every page." max={800} value={v.disclaimer} onChange={(x) => set("disclaimer", x)} error={err.disclaimer} />
        </>
      )}
    </Editor>
  );
}
