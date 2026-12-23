const WEEKS = 8;
const DAY = 24 * 60 * 60 * 1000;

const calendarDay = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles" });

/** Counts Mondays, so every day of one week in Southern California gives the same number. */
function weekOf(moment: Date) {
  const day = Date.parse(calendarDay.format(moment)) / DAY;
  // Day 0, in 1970, was a Thursday.
  return Math.floor((day + 3) / 7);
}

/**
 * How many leads came in each week, oldest week first and this week last. `monday`
 * is midnight UTC on the week's first day, so show it in UTC.
 */
export function leadsPerWeek(receivedAt: Date[], now = new Date()) {
  const thisWeek = weekOf(now);
  return Array.from({ length: WEEKS }, (_, index) => {
    const week = thisWeek - (WEEKS - 1) + index;
    return {
      monday: new Date((week * 7 - 3) * DAY),
      count: receivedAt.filter((moment) => weekOf(moment) === week).length,
    };
  });
}
