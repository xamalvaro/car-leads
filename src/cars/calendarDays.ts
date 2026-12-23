import type { Timing } from "@/budgetPlan/budgetPlan";

const DAY = 24 * 60 * 60 * 1000;
const DAYS_LEFT: Record<Timing, number> = { thisWeek: 7, thisMonth: 30, justLooking: 0 };

/**
 * The six weeks a wall calendar shows for the month of `today`, such as
 * "2026-12-23". `daysAway` is 0 for today. Marked days are the ones the shopper
 * has left to buy.
 */
export function calendarDays(today: string, timing?: Timing) {
  const now = Date.parse(today);
  const month = today.slice(0, 7);
  const first = Date.parse(`${month}-01`);
  const firstShown = first - new Date(first).getUTCDay() * DAY;
  const daysLeft = timing ? DAYS_LEFT[timing] : 0;

  return Array.from({ length: 42 }, (_, index) => {
    const time = firstShown + index * DAY;
    const daysAway = (time - now) / DAY;
    const day = new Date(time).toISOString();
    return {
      number: Number(day.slice(8, 10)),
      inMonth: day.startsWith(month),
      daysAway,
      marked: daysAway >= 0 && daysAway < daysLeft,
    };
  });
}
