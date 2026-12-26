import assert from "node:assert/strict";
import test from "node:test";
import { boardInput, defaultContent, type SectionKey, sections } from "../src/lib/content";
import { fitHeadline } from "../src/lib/headline";

const person = { name: "A", position: "B", school: "", classYear: "", bio: "", linkedin: "", photoUrl: "", visible: true };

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
