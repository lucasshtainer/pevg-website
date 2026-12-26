import assert from "node:assert/strict";
import test from "node:test";
import { siteUrl } from "../src/lib/site";

test("SITE_URL works with or without https:// and never breaks the site", () => {
  const read = (value: string) => {
    process.env.SITE_URL = value;
    return siteUrl();
  };
  assert.equal(read("pevg.example"), "https://pevg.example");
  assert.equal(read("https://pevg.example/"), "https://pevg.example");
  assert.equal(read("not a url"), "http://localhost:3000");
  assert.equal(read(""), "http://localhost:3000");
});

test("the address falls back to the one Render gives", () => {
  process.env.SITE_URL = "";
  process.env.RENDER_EXTERNAL_URL = "https://pevg.onrender.example";
  assert.equal(siteUrl(), "https://pevg.onrender.example");
  delete process.env.RENDER_EXTERNAL_URL;
});
