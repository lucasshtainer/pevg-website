import { boolean, index, integer, jsonb, pgTable, primaryKey, serial, text, timestamp, uuid } from "drizzle-orm/pg-core";

const stamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
};

export const boardMembers = pgTable("board_members", {
  id: uuid("id").primaryKey(),
  name: text("name").notNull(),
  /** Which part of the Team page: "board" or "analysts". */
  team: text("team").notNull().default("board"),
  position: text("position").notNull(),
  school: text("school").notNull().default(""),
  classYear: text("class_year").notNull().default(""),
  bio: text("bio").notNull().default(""),
  linkedin: text("linkedin").notNull().default(""),
  email: text("email").notNull().default(""),
  photoUrl: text("photo_url").notNull().default(""),
  sort: integer("sort").notNull().default(0),
  visible: boolean("visible").notNull().default(true),
  ...stamps,
});

export const speakers = pgTable("speakers", {
  id: uuid("id").primaryKey(),
  name: text("name").notNull(),
  title: text("title").notNull().default(""),
  firm: text("firm").notNull().default(""),
  bio: text("bio").notNull().default(""),
  linkedin: text("linkedin").notNull().default(""),
  photoUrl: text("photo_url").notNull().default(""),
  featured: boolean("featured").notNull().default(false),
  sort: integer("sort").notNull().default(0),
  visible: boolean("visible").notNull().default(true),
  ...stamps,
});

export const events = pgTable(
  "events",
  {
    id: uuid("id").primaryKey(),
    slug: text("slug").notNull().unique(),
    title: text("title").notNull(),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    endsAt: timestamp("ends_at", { withTimezone: true }),
    location: text("location").notNull().default(""),
    description: text("description").notNull().default(""),
    imageUrl: text("image_url").notNull().default(""),
    rsvpUrl: text("rsvp_url").notNull().default(""),
    published: boolean("published").notNull().default(false),
    ...stamps,
  },
  (t) => [index("events_starts_at_idx").on(t.startsAt)],
);

export const eventSpeakers = pgTable(
  "event_speakers",
  {
    eventId: uuid("event_id").notNull().references(() => events.id, { onDelete: "cascade" }),
    speakerId: uuid("speaker_id").notNull().references(() => speakers.id, { onDelete: "cascade" }),
    sort: integer("sort").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.eventId, t.speakerId] })],
);

/** The pages in the menu. "kind" is one of the built-in pages, or "page" for one made in the admin panel. */
export const tabs = pgTable("tabs", {
  id: uuid("id").primaryKey(),
  kind: text("kind").notNull(),
  slug: text("slug").notNull().unique(),
  label: text("label").notNull(),
  heading: text("heading").notNull().default(""),
  tone: text("tone").notNull().default("blue"),
  art: text("art").notNull().default("none"),
  imageUrl: text("image_url").notNull().default(""),
  blocks: jsonb("blocks").notNull().default([]),
  sort: integer("sort").notNull().default(0),
  visible: boolean("visible").notNull().default(true),
  ...stamps,
});

/** One row per group of site text. The shape of each value is defined in lib/content.ts. */
export const settings = pgTable("settings", {
  key: text("key").primaryKey(),
  value: jsonb("value").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Uploaded photos, used when no Blob store is connected. The data is base64 text. */
export const images = pgTable("images", {
  name: text("name").primaryKey(),
  data: text("data").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Records which placeholder sets were added, so deleted placeholders never come back. */
export const seedMarks = pgTable("seed_marks", {
  key: text("key").primaryKey(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const loginAttempts = pgTable(
  "login_attempts",
  {
    id: serial("id").primaryKey(),
    who: text("who").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("login_attempts_who_idx").on(t.who, t.createdAt)],
);
