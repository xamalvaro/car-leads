import type { Language } from "@/language/language";
import { formatDollars } from "@/money/dollars";
import { carName, formatMiles, listingLink, type Car } from "@/stock/car";
import { isInRange } from "@/stock/pickCars";
import { fill, wordsFor } from "@/words/words";
import type { NewLead } from "./newLead";

type Reachable = Pick<NewLead, "contactMethod" | "mobile" | "email">;

/** By email for a shopper who chose it, or who gave nothing else. By text for the rest. */
export function sendsBy({ contactMethod, mobile, email }: Reachable): "text" | "email" {
  return email && (contactMethod === "email" || !mobile) ? "email" : "text";
}

/** Whole dollars that a car could cost. */
export function isPrice(price: unknown): price is number {
  return Number.isInteger(price) && Number(price) > 0 && Number(price) < 1_000_000;
}

/** The message with the cars, in the language the shopper chose. */
export function offerMessage({
  name,
  dealerName,
  language,
  priceRange,
  cars,
}: {
  name: string;
  dealerName: string;
  language: Language;
  priceRange: NewLead["priceRange"];
  cars: Car[];
}) {
  const words = wordsFor(language).offerMessage;
  const list = cars.flatMap((car, index) => {
    const line = fill(words.car, {
      number: String(index + 1),
      car: carName(car),
      miles: formatMiles(car.miles),
      price: formatDollars(car.price),
    });
    const note = isInRange(car.price, priceRange) ? "" : ` ${words.outsideRange}`;
    return [line + note, listingLink(car) ?? []].flat();
  });
  return {
    subject: fill(words.subject, { dealer: dealerName }),
    body: [
      fill(words.greeting, { name: name.split(/\s+/)[0], dealer: dealerName }),
      cars.length === 1 ? words.one : fill(words.several, { count: String(cars.length) }),
      "",
      ...list,
      "",
      words.price,
      "",
      words.reply,
    ].join("\n"),
  };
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
