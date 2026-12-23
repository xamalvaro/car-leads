import { expect, it } from "vitest";
import { leadsPerWeek } from "@/leads/leadsPerWeek";

// A Tuesday evening in Southern California, already Wednesday in UTC.
const NOW = new Date("2026-12-23T01:00:00Z");

it("covers eight weeks, ending with this one", () => {
  const weeks = leadsPerWeek([], NOW);
  expect(weeks.map(({ monday }) => monday.toISOString().slice(0, 10))).toEqual([
    "2026-11-02", "2026-11-09", "2026-11-16", "2026-11-23",
    "2026-11-30", "2026-12-07", "2026-12-14", "2026-12-21",
  ]);
  expect(weeks.every(({ count }) => count === 0)).toBe(true);
});

it("starts a week on Monday in Southern California, not in UTC", () => {
  const sundayNight = new Date("2026-12-21T07:59:00Z");
  const mondayMorning = new Date("2026-12-21T08:00:00Z");
  const counts = leadsPerWeek([sundayNight, mondayMorning, NOW], NOW).map(({ count }) => count);
  expect(counts).toEqual([0, 0, 0, 0, 0, 0, 1, 2]);
});

it("leaves out leads from before the first week", () => {
  const counts = leadsPerWeek([new Date("2026-11-02T07:59:00Z")], NOW).map(({ count }) => count);
  expect(counts).toEqual([0, 0, 0, 0, 0, 0, 0, 0]);
});
