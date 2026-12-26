import type { CarUse } from "@/cars/carUse";
import { PRICE_RANGES, type NewLead } from "@/leads/newLead";
import { carName, type BodyType, type Car } from "./car";

/** The most cars a shopper is promised. */
export const MOST_CARS = 3;

/**
 * All the bot knows about the shopper. It never sees a name, language, ZIP code or
 * income, so none of them can change which cars someone is shown.
 */
export type Wish = Pick<NewLead, "carUse" | "priceRange" | "wantedCar">;

export type Suggestion = {
  car: Car;
  /** How the car matches what the shopper typed. Null if it doesn't, or they typed nothing. */
  asked: "model" | "make" | "bodyType" | null;
  /** The body type is a good one for what the car is for. */
  suitsUse: boolean;
  /** Where the price is, seen from the shopper's range. Null if they gave none. */
  price: "within" | "above" | "below" | null;
};

export type Picked = {
  /** Up to three, the best first. Fewer when fewer fit. */
  picks: Suggestion[];
  /** Every other car in stock, the best first, for a salesperson who wants another. */
  others: Suggestion[];
  /** How many cars were left after each step. */
  counts: { inStock: number; inRange: number; fitting: number };
};

/** How well each body type suits a use, from 1 to 3. One that is not here does not fit. */
const FIT: Record<CarUse, Partial<Record<BodyType, number>>> = {
  family: { suv: 3, minivan: 3, wagon: 2, sedan: 1 },
  work: { truck: 3, van: 3, sedan: 2, hatchback: 2, suv: 1, wagon: 1 },
  school: { sedan: 3, hatchback: 3, coupe: 2, suv: 1, wagon: 1 },
  errands: { hatchback: 3, sedan: 2, suv: 2, wagon: 2, minivan: 1, coupe: 1 },
};
const GOOD_FIT = 2;

/** Words for a body type, in both languages and without accents. */
const BODY_WORDS: Record<string, BodyType[]> = {
  suv: ["suv"],
  camioneta: ["suv", "truck"],
  minivan: ["minivan"],
  van: ["minivan", "van"],
  sedan: ["sedan"],
  hatchback: ["hatchback"],
  wagon: ["wagon"],
  coupe: ["coupe"],
  cupe: ["coupe"],
  truck: ["truck"],
  pickup: ["truck"],
  troca: ["truck"],
};
const SHORT_MAKES: Record<string, string> = { chevy: "chevrolet", vw: "volkswagen" };

/** What each kind of match is worth. Only their order matters, not the numbers. */
const POINTS = { model: 200, bodyType: 60, make: 40, fit: 30, sameModelAgain: -25 };
const MILES_PER_POINT = 5000;
const POINTS_PER_YEAR = 2;

const plain = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
const joined = (text: string) => plain(text).replace(/[^a-z0-9]/g, "");

/** Every one, two or three words in a row, joined, so that "cr v" finds a CR-V. */
function phrasesIn(typed: string): Set<string> {
  const words = plain(typed).split(/[^a-z0-9]+/).filter(Boolean);
  return new Set(
    words.flatMap((word, index) => [
      SHORT_MAKES[word] ?? word,
      words.slice(index, index + 2).join(""),
      words.slice(index, index + 3).join(""),
    ]),
  );
}

function askedFor({ make, model, bodyType }: Car, phrases: Set<string>): Suggestion["asked"] {
  const sameMake = phrases.has(joined(make));
  // A model called "3" is only meant when its make is there too.
  if (phrases.has(joined(model)) && (sameMake || joined(model).length > 1)) return "model";
  if (sameMake) return "make";
  return [...phrases].some((phrase) => BODY_WORDS[phrase]?.includes(bodyType)) ? "bodyType" : null;
}

/** Each range is named after where it starts, and ends where the next one starts. */
function priceLimits(range: (typeof PRICE_RANGES)[number]) {
  const start = (name?: string) =>
    name === undefined ? Infinity : name.startsWith("under") ? 0 : Number(name.replace("from", ""));
  return { from: start(range), below: start(PRICE_RANGES[PRICE_RANGES.indexOf(range) + 1]) };
}

function comparePrice(
  price: number,
  range: Wish["priceRange"],
): { price: Suggestion["price"]; dollarsOutside: number } {
  if (!range) return { price: null, dollarsOutside: 0 };
  const { from, below } = priceLimits(range);
  if (price < from) return { price: "below", dollarsOutside: from - price };
  if (price >= below) return { price: "above", dollarsOutside: price - below + 1 };
  return { price: "within", dollarsOutside: 0 };
}

/**
 * Picks up to three cars from a dealer's stock for one shopper, for a salesperson to
 * check. The same stock and wish always give the same cars. A car outside the price
 * range, or of a kind that does not suit the use, is never picked to fill up the three.
 */
export function pickCars(stock: Car[], { carUse, priceRange, wantedCar }: Wish): Picked {
  const phrases = phrasesIn(wantedCar ?? "");
  const newest = Math.max(...stock.map(({ year }) => year));

  const ranked = stock
    .map((car) => {
      const fit = FIT[carUse][car.bodyType] ?? 0;
      const asked = askedFor(car, phrases);
      const { price, dollarsOutside } = comparePrice(car.price, priceRange);
      const inRange = dollarsOutside === 0;
      return {
        suggestion: { car, asked, suitsUse: fit >= GOOD_FIT, price },
        inRange,
        dollarsOutside,
        fits: inRange && (fit > 0 || asked !== null),
        points:
          fit * POINTS.fit +
          (asked ? POINTS[asked] : 0) -
          car.miles / MILES_PER_POINT -
          (newest - car.year) * POINTS_PER_YEAR,
      };
    })
    .sort(
      (a, b) =>
        Number(b.fits) - Number(a.fits) ||
        // For a salesperson looking further: the closest to the range first.
        a.dollarsOutside - b.dollarsOutside ||
        b.points - a.points ||
        a.suggestion.car.price - b.suggestion.car.price ||
        (a.suggestion.car.id < b.suggestion.car.id ? -1 : 1),
    );

  const fitting = ranked.filter(({ fits }) => fits);
  const picks: typeof ranked = [];
  while (picks.length < Math.min(MOST_CARS, fitting.length)) {
    // Three of the same model are hardly a choice, unless it is the one they asked for.
    const points = ({ suggestion: { car, asked }, points }: (typeof ranked)[number]) =>
      asked !== "model" && picks.some(({ suggestion }) => suggestion.car.model === car.model)
        ? points + POINTS.sameModelAgain
        : points;
    const left = fitting.filter((option) => !picks.includes(option));
    picks.push(left.reduce((best, option) => (points(option) > points(best) ? option : best)));
  }

  return {
    picks: picks.map(({ suggestion }) => suggestion),
    others: ranked.filter((option) => !picks.includes(option)).map(({ suggestion }) => suggestion),
    counts: {
      inStock: stock.length,
      inRange: ranked.filter(({ inRange }) => inRange).length,
      fitting: fitting.length,
    },
  };
}

/** The suggestions whose name or stock number has every word that was typed. */
export function findCars(suggestions: Suggestion[], typed: string): Suggestion[] {
  const words = plain(typed).split(/\s+/).filter(Boolean);
  return suggestions.filter(({ car }) => {
    const text = plain(`${carName(car)} ${car.id}`);
    return words.every((word) => text.includes(word) || joined(text).includes(joined(word) || word));
  });
}
