import { describe, expect, it } from "vitest";
import { calendarDays } from "@/cars/calendarDays";

const marked = (today: string, timing?: Parameters<typeof calendarDays>[1]) =>
  calendarDays(today, timing)
    .filter((day) => day.marked)
    .map(({ number }) => number);

describe("calendarDays", () => {
  it("starts on the Sunday before the month", () => {
    const days = calendarDays("2026-12-23");
    expect(days.slice(0, 3).map(({ number, inMonth }) => [number, inMonth])).toEqual([
      [29, false],
      [30, false],
      [1, true],
    ]);
    expect(days.find(({ daysAway }) => daysAway === 0)?.number).toBe(23);
  });

  it("marks seven days for this week", () => {
    expect(marked("2026-12-23", "thisWeek")).toEqual([23, 24, 25, 26, 27, 28, 29]);
  });

  it("goes on into the next month", () => {
    expect(marked("2026-12-29", "thisWeek")).toEqual([29, 30, 31, 1, 2, 3, 4]);
    expect(marked("2026-12-01", "thisMonth")).toHaveLength(30);
    // Late in the month, all the days left on this page
    expect(marked("2026-12-31", "thisMonth")).toEqual([31, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
  });

  it("marks one picked day", () => {
    expect(marked("2026-12-23", "2026-12-28")).toEqual([28]);
  });

  it("marks nothing without a hurry or an answer", () => {
    expect(marked("2026-12-23", "justLooking")).toEqual([]);
    expect(marked("2026-12-23")).toEqual([]);
  });
});
