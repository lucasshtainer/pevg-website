import assert from "node:assert/strict";
import test from "node:test";
import { fromNewYork, isPast, toNewYork } from "../src/lib/time";

test("New York times survive a round trip in winter and summer", () => {
  assert.equal(fromNewYork("2027-01-15T18:00")!.toISOString(), "2027-01-15T23:00:00.000Z");
  assert.equal(fromNewYork("2027-07-15T18:00")!.toISOString(), "2027-07-15T22:00:00.000Z");
  assert.equal(toNewYork(new Date("2027-07-15T22:00:00Z")), "2027-07-15T18:00");
});

test("times that do not exist are rejected", () => {
  assert.equal(fromNewYork("2027-03-14T02:30"), null); // clocks skip this half hour
  assert.equal(fromNewYork("2027-02-31T10:00"), null);
});

test("events become past at the right moment", () => {
  const startsAt = fromNewYork("2027-03-01T18:00")!;
  const endsAt = fromNewYork("2027-03-01T19:30")!;
  assert.equal(isPast({ startsAt, endsAt }, fromNewYork("2027-03-01T19:00")!), false);
  assert.equal(isPast({ startsAt, endsAt }, fromNewYork("2027-03-01T19:30")!), true);
  // Without an end time it stays upcoming until midnight in New York, not in UTC.
  assert.equal(isPast({ startsAt, endsAt: null }, fromNewYork("2027-03-01T23:30")!), false);
  assert.equal(isPast({ startsAt, endsAt: null }, fromNewYork("2027-03-02T00:01")!), true);
});
