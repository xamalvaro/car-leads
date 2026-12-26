import type { Language } from "@/language/language";
import { fill, type Words } from "@/words/words";
import { californiaDay } from "./californiaDay";
import type { NewLead } from "./newLead";

type Asked = Pick<NewLead, "request" | "contactMethod" | "visitDay">;

/**
 * What the shopper wants the dealer to do. Only "visit" is read from the request, because
 * someone who wants a text or an email may be saved as asking for a call.
 */
export function askedFor({ request, contactMethod, visitDay }: Asked, now = new Date()) {
  if (request !== "visit") return { kind: contactMethod, day: null, coming: false } as const;
  const day = visitDay || null;
  return { kind: "visit", day, coming: !!day && day >= californiaDay(now) } as const;
}

/** Whether calling is the way to reach them, for a request or to settle a visit. */
export function wantsCall({ contactMethod, mobile }: Pick<NewLead, "contactMethod" | "mobile">) {
  return contactMethod === "call" && !!mobile;
}

/** Writes a day such as "2026-12-27", which has no time zone, as "Sun, Dec 27". */
export function visitDayText(day: string, language: Language) {
  return new Intl.DateTimeFormat(`${language}-US`, {
    timeZone: "UTC",
    weekday: "short",
    month: "short",
    day: "numeric",
  }).format(new Date(day));
}

/** Such as "Visit on Sun, Dec 27" or "Call in the evening". */
export function askedForText(
  lead: Asked & Pick<NewLead, "callTime">,
  language: Language,
  { leadPage: { asked } }: Words,
) {
  const { kind, day } = askedFor(lead);
  if (kind === "visit") {
    return day ? fill(asked.visit, { day: visitDayText(day, language) }) : asked.visitNoDay;
  }
  return kind === "call" && lead.callTime ? asked.callAt[lead.callTime] : asked[kind];
}
