import assert from "node:assert/strict";
import test from "node:test";
import { createToken, passwordMatches, SESSION_DAYS, verifyToken } from "../src/server/token";

const secrets = { password: "example-password", secret: "s".repeat(40) };

test("a token works until it expires", () => {
  const token = createToken(secrets, 0);
  assert.equal(verifyToken(secrets, token, 1), true);
  assert.equal(verifyToken(secrets, token, SESSION_DAYS * 86_400_000 + 1), false);
});

test("changing the password or the secret ends every session", () => {
  const token = createToken(secrets);
  assert.equal(verifyToken({ ...secrets, password: "another" }, token), false);
  assert.equal(verifyToken({ ...secrets, secret: "t".repeat(40) }, token), false);
});

test("edited and malformed tokens fail", () => {
  const token = createToken(secrets);
  const [expires, mac] = token.split(".");
  assert.equal(verifyToken(secrets, `${Number(expires) + 1}.${mac}`), false);
  for (const bad of [undefined, "", "1.2", `${expires}.`, `${expires}.${"A".repeat(43)}`]) assert.equal(verifyToken(secrets, bad), false);
});

test("password check", () => {
  assert.equal(passwordMatches(secrets, "example-password"), true);
  assert.equal(passwordMatches(secrets, "Example-password"), false);
  assert.equal(passwordMatches(secrets, ""), false);
});
