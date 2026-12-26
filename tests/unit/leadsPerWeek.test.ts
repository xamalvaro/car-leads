import { describe, expect, it } from "vitest";
import { leadsPerWeek } from "@/leads/leadsPerWeek";
import { byUrgency, timeSince } from "@/leads/urgency";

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

describe("the most urgent leads", () => {
  // NOW is still December 22 in Southern California.
  const lead = (id: string, days: number, changes: Partial<Parameters<typeof byUrgency>[0][number]>) => ({
    id, status: "new" as const, waiting: true, timing: null, request: "call" as const, contactMethod: "call" as const,
    visitDay: null, receivedAt: new Date(NOW.getTime() - days * 24 * 60 * 60 * 1000), ...changes,
  });

  it("are a visit nobody answered in time, visits coming up, this week, the longest wait, the answered and the finished ones", () => {
    const visit = (visitDay: string | null) => ({ request: "visit" as const, visitDay });
    const leads = [
      lead("sold", 9, { status: "sold", ...visit("2026-12-23") }),
      lead("bad", 20, { status: "bad", timing: "thisWeek" }),
      lead("reached", 9, { status: "reached", waiting: false, timing: "thisWeek" }),
      lead("got cars", 30, { waiting: false, timing: "thisWeek" }),
      lead("got cars, wants to visit", 1, { waiting: false, ...visit("2026-12-23") }),
      lead("got cars, visit passed", 3, { waiting: false, ...visit("2026-12-20") }),
      lead("fresh", 0, {}),
      lead("waiting", 8, {}),
      lead("this week", 1, { timing: "thisWeek" }),
      lead("visit without a day", 2, visit(null)),
      lead("visit that passed", 5, visit("2026-12-21")),
      lead("later visit", 6, visit("2026-12-25")),
      lead("visit today", 1, { status: "reached", waiting: false, ...visit("2026-12-22") }),
    ];
    expect(byUrgency(leads, NOW).map(({ id }) => id)).toEqual([
      "visit that passed", "visit today", "later visit", "visit without a day", "this week", "waiting", "fresh",
      "got cars, wants to visit", "got cars", "got cars, visit passed", "reached", "bad", "sold",
    ]);
  });

  it.each([
    [20 * 1000, "1 minute", "1 minuto"],
    [59 * 60 * 1000, "59 minutes", "59 minutos"],
    [47 * 60 * 60 * 1000, "47 hours", "47 horas"],
    [50 * 60 * 60 * 1000, "2 days", "2 días"],
  ])("say after %i milliseconds that they waited %s", (wait, english, spanish) => {
    const since = new Date(NOW.getTime() - wait);
    expect(timeSince(since, "en", NOW)).toBe(english);
    expect(timeSince(since, "es", NOW)).toBe(spanish);
  });
});
