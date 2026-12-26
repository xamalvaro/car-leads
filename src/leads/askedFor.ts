import type { Language } from "@/language/language";
import { fill, type Words } from "@/words/words";
import { californiaDay } from "./californiaDay";
import type { NewLead } from "./newLead";
import { isOpen, type LeadStatus } from "./status";

type Asked = Pick<NewLead, "request" | "contactMethod" | "visitDay">;

/**
 * What the shopper wants the dealer to do. Only "visit" is read from the request, because
 * someone who wants a text or an email may be saved as asking for a call.
 */
export function askedFor({ request, contactMethod, visitDay }: Asked, now = new Date()) {
  if (request !== "visit") return { kind: contactMethod, day: null, coming: false, passed: false } as const;
  const day = visitDay || null;
  const coming = !!day && day >= californiaDay(now);
  return { kind: "visit", day, coming, passed: !!day && !coming } as const;
}

type Callable = Pick<NewLead, "contactMethod" | "mobile"> & { status: LeadStatus };

/**
 * Whether the next thing to do is to call them, for a request or to settle a visit. Not
 * after a sale, or for a wrong number.
 */
export function callsFirst({ contactMethod, mobile, status }: Callable) {
  return contactMethod === "call" && !!mobile && (isOpen(status) || status === "came_in");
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
