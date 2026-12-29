/** The pages that come with the site. They can be renamed, restyled, reordered and hidden, but not deleted. */
export const builtInTabs = [
  { kind: "about", slug: "about", label: "About", art: "library", edit: "/admin/about" },
  { kind: "board", slug: "team", label: "Team", art: "rooftops", edit: "/admin/team/board" },
  { kind: "events", slug: "events", label: "Events", art: "hall", edit: "/admin/events" },
  { kind: "speakers", slug: "speakers", label: "Speakers", art: "midtown", edit: "/admin/speakers" },
  { kind: "contact", slug: "contact", label: "Contact", art: "downtown", edit: "/admin/contact" },
  { kind: "recruiting", slug: "recruiting", label: "Recruiting", art: "walk", edit: "/admin/recruiting" },
] as const;

export type BuiltIn = (typeof builtInTabs)[number]["kind"];

export const tones = { blue: "Light blue", white: "White", navy: "Navy" } as const;
export type Tone = keyof typeof tones;

export const arts = {
  library: "Library",
  rooftops: "Rooftops",
  hall: "Hall",
  walk: "Hall and students",
  downtown: "Downtown",
  midtown: "Midtown",
  none: "No drawing",
} as const;
export type Art = keyof typeof arts;

/** Addresses the site already uses for something else. */
export const takenSlugs: readonly string[] = [...builtInTabs.flatMap((t) => [t.kind, t.slug]), "home", "admin", "api", "uploads", "index"];

/** The two groups on the Team page, in the order they appear. */
export const teams = { board: "Board", analysts: "Analysts" } as const;
export type TeamKey = keyof typeof teams;

/** Everything on the Team page that can be hidden on its own. */
export const teamParts = { ...teams, founders: "Founding members", operating: "Operating body" } as const;
export type TeamPart = keyof typeof teamParts;
