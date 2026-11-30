import assert from "node:assert/strict";
import test from "node:test";
import { formatRelativeTime } from "./relativeTime.ts";

process.env.TZ = "Europe/London";

test("formats recent dates and noon in the viewer's time zone", () => {
  const now = new Date("2026-11-30T12:00:00Z");
  assert.equal(formatRelativeTime("2026-11-30T20:04:00Z", now), "Today, 8:04pm");
  assert.equal(formatRelativeTime("2026-11-29T07:14:00Z", now), "Yesterday, 7:14am");
  assert.equal(formatRelativeTime("2026-11-26T12:00:00Z", now), "Thursday, 12:00 noon");
  assert.equal(formatRelativeTime("2026-11-20T12:30:00Z", now), "Last Week Friday, 12:30pm");
});

test("uses calendar days across daylight saving and falls back for older or future dates", () => {
  const now = new Date("2026-03-30T00:30:00+01:00");
  assert.equal(formatRelativeTime("2026-03-29T00:30:00Z", now), "Yesterday, 12:30am");
  assert.equal(formatRelativeTime("2026-03-16T08:00:00Z", now), "16 Mar 2026, 8:00am");
  assert.equal(formatRelativeTime("2026-03-31T08:00:00+01:00", now), "31 Mar 2026, 8:00am");
  assert.equal(formatRelativeTime("not a date", now), "Invalid date");
});
