import assert from "node:assert/strict";
import test from "node:test";
import { boardInput, defaultContent, type SectionKey, sections, tabInput } from "../src/lib/content";
import { fitHeadline } from "../src/lib/headline";
import { builtInTabs, takenSlugs } from "../src/lib/tabs";

const person = { name: "A", team: "board", email: "", position: "B", school: "", classYear: "", bio: "", linkedin: "", photoUrl: "", visible: true };

test("the default content passes its own rules", () => {
  for (const key of Object.keys(sections) as SectionKey[]) sections[key].parse(defaultContent[key]);
});

test("links are completed, and unsafe ones are rejected", () => {
  assert.equal(boardInput.parse({ ...person, linkedin: "linkedin.com/in/a" }).linkedin, "https://linkedin.com/in/a");
  for (const linkedin of ["javascript:alert(1)", "data:text/html,x", "https://nodot", "not a link"]) {
    assert.equal(boardInput.safeParse({ ...person, linkedin }).success, false, linkedin);
  }
});

test("only images stored by this site are accepted", () => {
  const ok = (photoUrl: string) => boardInput.safeParse({ ...person, photoUrl }).success;
  assert.equal(ok("/uploads/3f1c-aa.jpg"), true);
  assert.equal(ok("https://abc123.public.blob.vercel-storage.com/images/a-b.webp"), true);
  assert.equal(ok("https://example.com/a.jpg"), false);
  assert.equal(ok("/uploads/../../secret.jpg"), false);
});

test("the headline keeps every word and stays readable", () => {
  for (const text of ["PEVG", "Learn how private markets work", "word ".repeat(18).trim(), "x".repeat(90)]) {
    const fit = fitHeadline(text);
    assert.equal(fit.lines.join(" "), text);
    assert.ok(fit.lines.length <= 3 && fit.wide <= 15 && fit.phone >= 7);
  }
});

test("the built-in tabs pass the rules for tabs, and their addresses are taken", () => {
  for (const t of builtInTabs) {
    tabInput.parse({ label: t.label, heading: "", tone: "blue", art: t.art, imageUrl: "", visible: true, blocks: [] });
    assert.ok(takenSlugs.includes(t.kind));
  }
});

test("a tab only accepts known styles, stored pictures and safe links", () => {
  const tab = { label: "New board", heading: "", tone: "navy", art: "none", imageUrl: "", visible: true, blocks: [] as unknown[] };
  const block = (patch: object) => ({ ...tab, blocks: [{ id: "a", title: "", text: "", imageUrl: "", people: [{ id: "b", name: "A", detail: "", photoUrl: "", linkedin: "", ...patch }] }] });
  assert.equal(tabInput.safeParse(tab).success, true);
  assert.equal(tabInput.safeParse({ ...tab, label: " " }).success, false);
  assert.equal(tabInput.safeParse({ ...tab, tone: "red" }).success, false);
  assert.equal(tabInput.safeParse(block({})).success, true);
  assert.equal(tabInput.safeParse(block({ linkedin: "javascript:alert(1)" })).success, false);
  assert.equal(tabInput.safeParse(block({ photoUrl: "https://example.com/a.jpg" })).success, false);
});

test("board members need a position, analysts do not, and emails are checked", () => {
  const ok = (patch: object) => boardInput.safeParse({ ...person, ...patch }).success;
  assert.equal(ok({ position: "" }), false);
  assert.equal(ok({ position: "", team: "analysts" }), true);
  assert.equal(ok({ team: "other" }), false);
  assert.equal(ok({ email: "name@example.com" }), true);
  assert.equal(ok({ email: "javascript:x" }), false);
});
