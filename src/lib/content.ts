import { z } from "zod";
import { type Art, arts, type TeamKey, teams, type Tone, tones } from "./tabs";

// Shapes and limits for everything a board member can type.
// The server validates against these on every save.

const line = (max: number, label = "This field") => z.string().trim().max(max, `${label} can be at most ${max} characters.`);
const required = (max: number, label: string) => line(max, label).min(1, `${label} is required.`);

/** Accepts an empty value or a web link. Adds https:// when it was left off. */
const link = z
  .string()
  .trim()
  .max(500, "Links can be at most 500 characters.")
  .transform((v) => (v && !/^[a-z][a-z0-9+.-]*:/i.test(v) ? `https://${v}` : v))
  .refine((v) => {
    if (!v) return true;
    try {
      const url = new URL(v);
      return (url.protocol === "https:" || url.protocol === "http:") && url.hostname.includes(".");
    } catch {
      return false;
    }
  }, "Enter a full web address, such as https://example.com.");

const id = z.uuid();

/** Only images this site stored itself. */
const image = z
  .string()
  .max(500)
  .refine(
    (v) =>
      v === "" ||
      /^\/uploads\/[a-z0-9-]+\.(jpg|png|webp)$/.test(v) ||
      /^https:\/\/[a-z0-9-]+\.public\.blob\.vercel-storage\.com\/[\w./-]+$/i.test(v),
    "That image was not uploaded here. Upload it again.",
  );

const localTime = z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, "Enter a date and time.");

const email = z.union([z.literal(""), z.email("Enter a full email address, such as name@example.com.").max(200)]);

export const boardInput = z
  .object({
  id: id.optional(),
  name: required(80, "Name"),
  team: z.enum(Object.keys(teams) as [TeamKey, ...TeamKey[]]),
  position: line(80, "Position"),
  school: line(80, "School"),
  classYear: line(20, "Class year"),
  bio: line(1000, "Description"),
  linkedin: link,
  email,
  photoUrl: image,
  visible: z.boolean(),
})
  .refine((v) => v.team !== "board" || v.position, { path: ["position"], message: "Position is required." });

export const speakerInput = z.object({
  id: id.optional(),
  name: required(80, "Name"),
  title: line(100, "Title"),
  firm: line(100, "Firm"),
  bio: line(1500, "Bio"),
  linkedin: link,
  photoUrl: image,
  featured: z.boolean(),
  visible: z.boolean(),
});

export const eventInput = z
  .object({
    id: id.optional(),
    title: required(120, "Title"),
    startsAt: localTime,
    endsAt: z.union([z.literal(""), localTime]),
    location: line(160, "Location"),
    description: line(5000, "Description"),
    imageUrl: image,
    rsvpUrl: link,
    published: z.boolean(),
    speakerIds: z.array(id).max(20, "Link at most 20 speakers."),
  })
  .refine((v) => !v.endsAt || v.endsAt > v.startsAt, {
    path: ["endsAt"],
    message: "The end time must be after the start time.",
  });

const itemId = z.string().min(1).max(60);

export const tabInput = z.object({
  id: id.optional(),
  label: required(24, "Menu name"),
  heading: line(60, "Page title"),
  tone: z.enum(Object.keys(tones) as [Tone, ...Tone[]]),
  art: z.enum(Object.keys(arts) as [Art, ...Art[]]),
  imageUrl: image,
  visible: z.boolean(),
  blocks: z
    .array(
      z.object({
        id: itemId,
        title: line(80, "Section heading"),
        text: line(5000, "Text"),
        imageUrl: image,
        people: z
          .array(z.object({ id: itemId, name: required(80, "Name"), detail: line(120, "Detail"), linkedin: link, photoUrl: image }))
          .max(40, "Add at most 40 people to a section."),
      }),
    )
    .max(12, "Add at most 12 sections."),
});
export type Block = z.output<typeof tabInput>["blocks"][number];

/** "scatter": the logo breaks into dots that draw the page. "logo": the logo slides together and moves into the menu. "paint": scrolling stirs the logo with a brush until it becomes the page. "zoom": scrolling expands the logo until the page opens through its eye. "chart": scrolling draws a climbing chart, and the screen parts along it. */
export const openingStyles = ["scatter", "logo", "paint", "zoom", "chart"] as const;
export type OpeningStyle = (typeof openingStyles)[number];

export const sections = {
  home: z.object({
    headline: required(90, "Headline"),
    intro: line(600, "Introduction"),
    openingEnabled: z.boolean(),
    openingStyle: z.enum(openingStyles),
    cornerLabels: z.array(line(40, "Corner label")).length(4),
    journeyTitle: required(80, "Member journey heading"),
    journeyStages: z.array(z.object({ name: required(20, "Stage name"), text: line(200, "Stage text") })).length(5),
    journeyNote: line(200, "Note under the line"),
  }),
  about: z.object({
    who: line(3000, "Who we are"),
    story: line(3000, "Our story"),
    learnIntro: line(600, "What members learn"),
    learn: z
      .array(z.object({ id: itemId, title: required(80, "Topic"), text: line(400, "Topic text") }))
      .max(12, "Add at most 12 topics."),
  }),
  recruiting: z
    .object({
      open: z.boolean(),
      intro: line(1000, "Introduction"),
      applyUrl: link,
      timeCommitment: line(600, "Time commitment"),
      timeline: z
        .array(z.object({ id: itemId, title: required(80, "Step"), date: line(60, "Date"), text: line(400, "Step text") }))
        .max(12, "Add at most 12 steps."),
      faqs: z
        .array(z.object({ id: itemId, question: required(200, "Question"), answer: required(1500, "Answer") }))
        .max(30, "Add at most 30 questions."),
    }),
  founders: z.object({
    visible: z.boolean(),
    title: required(60, "Heading"),
    people: z
      .array(
        z.object({
          id: itemId,
          name: required(80, "Name"),
          school: line(80, "School"),
          classYear: line(20, "Class year"),
          linkedin: link,
          visible: z.boolean(),
        }),
      )
      .max(60, "Add at most 60 people."),
  }),
  /** People who come to meetings but are not members of the club. */
  operating: z.object({
    visible: z.boolean(),
    title: required(60, "Heading"),
    people: z.array(z.object({ id: itemId, name: required(80, "Name"), linkedin: link })).max(200, "Add at most 200 people."),
  }),
  contact: z.object({
    email: z.union([z.literal(""), z.email("Enter a valid email address.").max(200)]),
    address: line(300, "Address"),
    instagram: link,
    linkedin: link,
    disclaimer: line(800, "Disclaimer"),
  }),
};

export type SectionKey = keyof typeof sections;
export type Content = { [K in SectionKey]: z.output<(typeof sections)[K]> };

export const defaultContent: Content = {
  home: {
    headline: "Learn how private markets work",
    intro:
      "The Private Equity & Venture Group is a student club at Columbia University. We study how private companies are found, funded, built and sold, and we learn it together.",
    openingEnabled: true,
    openingStyle: "chart",
    cornerLabels: ["Private Equity", "Venture Capital", "Columbia University", "New York, NY"],
    journeyTitle: "Your path through PEVG",
    journeyStages: [
      { name: "Initiation", text: "Join the club, meet the other members and learn how we work." },
      { name: "Education", text: "Learn the basics of private equity and venture capital, step by step." },
      { name: "Practice", text: "Use what you learned on case studies with other members." },
      { name: "Assessment", text: "Check what you know, get feedback and see what to work on next." },
      { name: "Leadership", text: "Teach newer members and help run the club." },
    ],
    journeyNote: "",
  },
  about: {
    who: "PEVG is a student club at Columbia University for people who want to understand private equity and venture capital. You do not need a finance background to take part.\n\n[Add more about who we are]",
    story: "[Add story]",
    learnIntro: "Members study both sides of private markets, from a first venture check to a full buyout.",
    learn: [
      { id: "sourcing", title: "Finding companies", text: "How investors search a market, build a view and decide where to spend their time." },
      { id: "diligence", title: "Diligence", text: "How to read financial statements, size a market and ask better questions." },
      { id: "modeling", title: "Valuation and modeling", text: "How to value a private company, and how a leveraged buyout model fits together." },
      { id: "terms", title: "Deal terms", text: "What a term sheet says, and who each clause protects." },
      { id: "careers", title: "Careers", text: "What people in private equity and venture capital do day to day." },
    ],
  },
  recruiting: {
    open: false,
    intro: "[Add a short introduction to recruiting: who should apply and what you look for]",
    applyUrl: "",
    timeCommitment: "[Add the weekly time commitment]",
    timeline: [
      { id: "info", title: "Information session", date: "[Date]", text: "[Add details]" },
      { id: "apply", title: "Applications due", date: "[Date]", text: "[Add details]" },
      { id: "interview", title: "Interviews", date: "[Date]", text: "[Add details]" },
      { id: "decision", title: "Decisions", date: "[Date]", text: "[Add details]" },
    ],
    faqs: [
      { id: "experience", question: "Do I need finance experience?", answer: "[Add answer]" },
      { id: "who", question: "Who can apply?", answer: "[Add answer]" },
      { id: "process", question: "What happens after I apply?", answer: "[Add answer]" },
    ],
  },
  founders: { visible: false, title: "Founding members", people: [] },
  operating: { visible: false, title: "Operating body", people: [] },
  contact: {
    email: "",
    address: "New York, NY",
    instagram: "",
    linkedin: "",
    disclaimer:
      "The Private Equity & Venture Group (PEVG) is run by students. This website is not an official publication of Columbia University, and nothing on it is investment advice.",
  },
};
