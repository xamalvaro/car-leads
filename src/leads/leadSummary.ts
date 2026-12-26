import type { Language } from "@/language/language";
import { formatDollars } from "@/money/dollars";
import { fill, type Words } from "@/words/words";
import { askedFor, askedForText, visitDayText } from "./askedFor";
import type { OpenLead } from "./leads";
import { DOWN_PAYMENTS, type NewLead } from "./newLead";

type Told = Pick<
  OpenLead,
  | "carUse"
  | "priceRange"
  | "downPayment"
  | "timing"
  | "tradeIn"
  | "payment"
  | "request"
  | "visitDay"
  | "callTime"
  | "contactMethod"
  | "language"
>;

/** The amount as the shopper tapped it, such as "$5,000 or more". Zero needs words of its own. */
export function downPaymentText(amount: NonNullable<NewLead["downPayment"]>, { contact }: Words) {
  const dollars = formatDollars(amount);
  return amount === DOWN_PAYMENTS.at(-1) ? fill(contact.orMore, { amount: dollars }) : dollars;
}

/** One line to read before calling. It only says what the shopper told us, and skips the rest. */
export function leadSummary(lead: Told, language: Language, words: Words) {
  const { contact, leadPage: { summary } } = words;
  const { kind, day } = askedFor(lead);
  const parts = [
    summary.carUse[lead.carUse],
    lead.priceRange && contact.priceRanges[lead.priceRange],
    lead.downPayment === 0 && summary.noDownPayment,
    lead.downPayment && fill(summary.downPayment, { amount: downPaymentText(lead.downPayment, words) }),
    lead.timing && summary.timing[lead.timing],
    lead.tradeIn && lead.tradeIn !== "none" && summary.tradeIn[lead.tradeIn],
    lead.payment && lead.payment !== "notSure" && summary.payment[lead.payment],
    kind === "visit" && day
      ? fill(summary.visit, { day: visitDayText(day, language) })
      : kind === "call" && lead.callTime
        ? askedForText(lead, language, words)
        : summary.wants[kind],
    summary.speaks[lead.language],
  ].filter((part) => typeof part === "string");
  const inOneLine = parts.map((part, index) => (index ? part[0].toLowerCase() + part.slice(1) : part));
  return `${inOneLine.join(", ")}.`;
}
