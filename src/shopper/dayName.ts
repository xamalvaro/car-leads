import type { Language } from "@/language/language";

/** Writes a day such as "2026-12-23" the way the shopper reads it. */
export function dayName(day: string, language: Language) {
  return new Intl.DateTimeFormat(`${language}-US`, {
    timeZone: "UTC",
    weekday: "short",
    month: "short",
    day: "numeric",
  }).format(new Date(day));
}
