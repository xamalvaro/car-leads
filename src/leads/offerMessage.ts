import type { Language } from "@/language/language";
import { formatDollars } from "@/money/dollars";
import { carName, formatMiles, listingLink, type Car } from "@/stock/car";
import { isAboveRange } from "@/stock/pickCars";
import { fill, wordsFor } from "@/words/words";
import { askedFor, visitDayText } from "./askedFor";
import type { OpenLead } from "./leads";
import type { NewLead } from "./newLead";
import { isOpen, statusAt } from "./status";

type Reachable = Pick<NewLead, "contactMethod" | "mobile" | "email">;

/** By email for a shopper who chose it, or who gave nothing else. By text for the rest. */
export function sendsBy({ contactMethod, mobile, email }: Reachable): "text" | "email" {
  return email && (contactMethod === "email" || !mobile) ? "email" : "text";
}

/** Whole dollars that a car could cost. */
export function isPrice(price: unknown): price is number {
  return Number.isInteger(price) && Number(price) > 0 && Number(price) < 1_000_000;
}

type Reader = Pick<
  OpenLead,
  "name" | "priceRange" | "request" | "visitDay" | "contactMethod" | "status" | "history"
>;

type Message = {
  lead: Reader;
  dealerName: string;
  cars: Car[];
  /** They already got cars from this dealer. */
  again: boolean;
  language: Language;
  /** When it goes out, or went out. */
  at?: Date;
};

/** The message with the cars. The shopper gets it in the language they chose. */
export function offerMessage({ lead, dealerName, cars, again, language, at = new Date() }: Message) {
  const words = wordsFor(language).offerMessage;
  const { name, priceRange } = lead;
  const { greeting, one, several } = again ? words.again : words;
  const visit = visitQuestion(lead, language, at);
  const list = cars.flatMap((car, index) => {
    const line = fill(words.car, {
      number: String(index + 1),
      car: carName(car),
      miles: formatMiles(car.miles),
      price: formatDollars(car.price),
    });
    const note = isAboveRange(car.price, priceRange) ? ` ${words.aboveRange}` : "";
    return [line + note, listingLink(car) ?? []].flat();
  });
  return {
    subject: fill(words.subject, { dealer: dealerName }),
    body: [
      fill(greeting, { name: name.split(/\s+/)[0], dealer: dealerName }),
      cars.length === 1 ? one : fill(several, { count: String(cars.length) }),
      "",
      ...list,
      "",
      words.price,
      "",
      ...(visit ? [visit, ""] : []),
      words.reply,
    ].join("\n"),
  };
}

/** What is still to be settled of the visit they asked for. Null if there is nothing to ask. */
function visitQuestion(lead: Reader, language: Language, at: Date): string | null {
  const { kind, day, passed } = askedFor(lead, at);
  if (kind !== "visit" || !isOpen(statusAt(lead, at))) return null;
  const { visit } = wordsFor(language).offerMessage;
  if (!day) return visit.noDay;
  return fill(passed ? visit.passed : visit.coming, { day: visitDayText(day, language) });
}

/** Opens the salesperson's own texting or email app with the message ready to send. */
export function messageLink(
  { mobile, email, ...shopper }: Reachable,
  { subject, body }: ReturnType<typeof offerMessage>,
) {
  const text = encodeURIComponent(body);
  return sendsBy({ mobile, email, ...shopper }) === "email"
    ? `mailto:${encodeURIComponent(email ?? "")}?subject=${encodeURIComponent(subject)}&body=${text}`
    : // iPhones want the & and Android wants the ?. Both accept the two together.
      `sms:+1${(mobile ?? "").replace(/\D/g, "")}?&body=${text}`;
}
