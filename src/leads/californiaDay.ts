import type { Language } from "@/language/language";

const DAY = 24 * 60 * 60 * 1000;

const format = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Los_Angeles",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** The calendar day in Southern California, such as "2026-12-23", wherever this runs. */
export function californiaDay(moment: Date) {
  return format.format(moment);
}

/** Writes a moment for dealers, who are in Southern California wherever the server runs. */
export function momentFormat(language: Language) {
  return new Intl.DateTimeFormat(`${language}-US`, {
    timeZone: "America/Los_Angeles",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

/** The same without the time. */
export function dayFormat(language: Language) {
  return new Intl.DateTimeFormat(`${language}-US`, {
    timeZone: "America/Los_Angeles",
    month: "short",
    day: "numeric",
  });
}

/** The seven days a shopper can ask to visit on, starting tomorrow. */
export function visitDays(now = new Date()) {
  const today = Date.parse(californiaDay(now));
  return Array.from({ length: 7 }, (_, index) =>
    new Date(today + (index + 1) * DAY).toISOString().slice(0, 10),
  );
}
