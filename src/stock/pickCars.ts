import type { CarUse } from "@/cars/carUse";
import { PRICE_RANGES, type NewLead } from "@/leads/newLead";
import { baseModel, kindsOf, readAskedCar, type AskedCar } from "./askedCar";
import { carName, type BodyType, type Car } from "./car";
import { plain, squeezed } from "./plainText";

/** The most cars a shopper is promised. */
export const MOST_CARS = 3;

/**
 * All the bot knows about the shopper. It never sees a name, language, ZIP code or
 * income, so none of them can change which cars someone is shown.
 */
export type Wish = Pick<NewLead, "carUse" | "priceRange" | "wantedCar">;

export type Suggestion = {
  car: Car;
  /**
   * How the car matches what the shopper typed. "similar" is the same kind of car as the
   * model they named. Null if it doesn't match, or they typed nothing.
   */
  asked: "model" | "similar" | "make" | "bodyType" | null;
  /** The body type is a good one for what the car is for. */
  suitsUse: boolean;
  /** Where the price is, seen from the shopper's range. Null if they gave none. */
  price: "within" | "above" | "below" | null;
  /** The bot could pick it: it is what they asked for, or near enough. */
  fits: boolean;
  /** A salesperson already sent it to this shopper. */
  alreadySent: boolean;
};

/** What the salesperson should know about the car the shopper typed. */
export type AskedNote =
  /** The bot could not make out a car in it. */
  | { kind: "unknown" }
  | { kind: "notInStock"; name: string }
  /** The one nearest to their price range is still outside it. */
  | { kind: "outsideRange"; car: Car }
  /** Nothing they asked for, or like it, is in their price range. */
  | { kind: "nothingLikeIt" }
  /** Everything like it that is in their price range was already sent. */
  | { kind: "noMoreLikeIt" };

export type Picked = {
  /** Up to three, the best first. Fewer when fewer fit. */
  picks: Suggestion[];
  /** Every other car in stock, the best first, for a salesperson who wants another. */
  others: Suggestion[];
  /** How many cars were left after each step. */
  counts: { inStock: number; inRange: number; fitting: number };
  notes: AskedNote[];
};

/** How well each body type suits a use, from 1 to 3. One that is not here does not fit. */
const FIT: Record<CarUse, Partial<Record<BodyType, number>>> = {
  family: { suv: 3, minivan: 3, wagon: 2, sedan: 1 },
  work: { truck: 3, van: 3, sedan: 2, hatchback: 2, suv: 1, wagon: 1 },
  school: { sedan: 3, hatchback: 3, coupe: 2, suv: 1, wagon: 1 },
  errands: { hatchback: 3, sedan: 2, suv: 2, wagon: 2, minivan: 1, coupe: 1 },
};
const GOOD_FIT = 2;

/** What each kind of match is worth. Only their order matters, not the numbers. */
const POINTS = { model: 1000, similar: 60, bodyType: 60, make: 40, fit: 30, sameModelAgain: -25 };
const MILES_PER_POINT = 5000;
const POINTS_PER_YEAR = 2;
/** How far outside the range the very model they asked for may be and still be picked. */
const DOLLARS_OUTSIDE_FOR_MODEL = 5000;

/** Whether it costs more than the shopper has in mind. */
export function isAboveRange(price: number, range: Wish["priceRange"]): boolean {
  return comparePrice(price, range).price === "above";
}

/** How a car matches what the shopper typed. */
function matchOf({ make, model, bodyType }: Car, asked: AskedCar): Suggestion["asked"] {
  const sameModel = (other: Pick<Car, "make" | "model">) =>
    baseModel(other.model) === baseModel(model) && squeezed(other.make) === squeezed(make);
  if (asked.models.some(sameModel)) return "model";
  if (asked.models.length) return asked.models.some((other) => other.bodyType === bodyType) ? "similar" : null;
  if (asked.bodyTypes.size) return asked.bodyTypes.has(bodyType) ? "bodyType" : null;
  return asked.makes.has(squeezed(make)) ? "make" : null;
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
 * check. The same stock and wish always give the same cars.
 *
 * Someone who names a model or a kind of car gets those, and cars like them, before
 * anything else. Only the model they named may be outside their price range, one car at
 * most and not by much. No other car is ever picked to fill up the three.
 *
 * A car that was already sent is never picked again, but a salesperson can still add it.
 */
export function pickCars(
  stock: Car[],
  { carUse, priceRange, wantedCar }: Wish,
  sentIds: ReadonlySet<string> = new Set(),
): Picked {
  const typed = wantedCar?.trim() ?? "";
  const asked = readAskedCar(typed, stock);
  const askedMakes = new Set([...asked.makes, ...asked.models.map(({ make }) => squeezed(make))]);
  const newest = Math.max(...stock.map(({ year }) => year));

  const ranked = stock
    .map((car) => {
      const fit = FIT[carUse][car.bodyType] ?? 0;
      const match = matchOf(car, asked);
      return {
        car,
        asked: match,
        alreadySent: sentIds.has(car.id),
        suitsUse: fit >= GOOD_FIT,
        suitsAtAll: fit > 0,
        ...comparePrice(car.price, priceRange),
        points:
          fit * POINTS.fit +
          (match && match !== "make" ? POINTS[match] : 0) +
          (askedMakes.has(squeezed(car.make)) ? POINTS.make : 0) -
          car.miles / MILES_PER_POINT -
          (newest - car.year) * POINTS_PER_YEAR,
      };
    })
    .sort(
      (a, b) =>
        // For a salesperson looking further: the closest to the range first.
        a.dollarsOutside - b.dollarsOutside ||
        b.points - a.points ||
        a.car.price - b.car.price ||
        (a.car.id < b.car.id ? -1 : 1),
    );

  const inRange = ranked.filter(({ dollarsOutside }) => dollarsOutside === 0);
  const nearest = ranked.filter((option) => option.asked === "model");
  const [nextNearest] = nearest.filter(({ alreadySent }) => !alreadySent);
  const outside = nextNearest?.dollarsOutside > 0 ? nextNearest : null;
  const likeIt = inRange.filter((option) => option.asked);
  const allSent = likeIt.length > 0 && likeIt.every(({ alreadySent }) => alreadySent);
  const namedCar = asked.models.length > 0 || asked.bodyTypes.size > 0;
  const suitable = [
    ...(outside && outside.dollarsOutside <= DOLLARS_OUTSIDE_FOR_MODEL ? [outside] : []),
    ...(namedCar && likeIt.length && !allSent ? likeIt : inRange.filter((option) => option.suitsAtAll || option.asked)),
  ];
  const fitting = suitable.filter(({ alreadySent }) => !alreadySent);

  const picks: typeof ranked = [];
  while (picks.length < Math.min(MOST_CARS, fitting.length)) {
    // Three of the same model are hardly a choice, unless it is the one they asked for.
    const points = ({ car, asked, points }: (typeof ranked)[number]) =>
      asked !== "model" && picks.some((pick) => pick.car.model === car.model)
        ? points + POINTS.sameModelAgain
        : points;
    const left = fitting.filter((option) => !picks.includes(option));
    picks.push(left.reduce((best, option) => (points(option) > points(best) ? option : best)));
  }

  const notes: AskedNote[] = [];
  if (typed && !namedCar && !asked.makes.size) notes.push({ kind: "unknown" });
  if (asked.models.length && !nearest.length) notes.push({ kind: "notInStock", name: nameOf(asked.models[0]) });
  if (outside) notes.push({ kind: "outsideRange", car: outside.car });
  if (namedCar && !likeIt.length) notes.push({ kind: "nothingLikeIt" });
  if (allSent) notes.push({ kind: "noMoreLikeIt" });

  const suggestion = (option: (typeof ranked)[number]): Suggestion => ({
    car: option.car,
    asked: option.asked,
    suitsUse: option.suitsUse,
    price: option.price,
    fits: fitting.includes(option),
    alreadySent: option.alreadySent,
  });
  const others = ranked.filter((option) => !picks.includes(option));
  // First the model they asked for, whatever it costs, then the rest that fit. What they
  // already got comes last.
  const inTurn = (option: (typeof ranked)[number]) =>
    option.alreadySent ? 3 : option.asked === "model" ? 0 : fitting.includes(option) ? 1 : 2;

  return {
    picks: picks.map(suggestion),
    others: others.sort((a, b) => inTurn(a) - inTurn(b)).map(suggestion),
    counts: { inStock: stock.length, inRange: inRange.length, fitting: fitting.length },
    notes,
  };
}

const nameOf = ({ make, model }: Pick<Car, "make" | "model">) => `${make} ${model}`;

/**
 * The suggestions that every typed word speaks of: it is in the name or stock number, or
 * it means that kind of car. `kinds` is what the list calls each kind, such as "Van de carga".
 */
export function findCars(
  suggestions: Suggestion[],
  typed: string,
  kinds: Record<BodyType, string>,
): Suggestion[] {
  const words = plain(typed)
    .replace(/\b(mini|pick)[\s-]+(?=van|up)/, "$1")
    .split(/\s+/)
    .filter(Boolean);
  return suggestions.filter(({ car }) => {
    const text = plain(`${carName(car)} ${car.id}`);
    const kind = plain(kinds[car.bodyType]).split(" ");
    return words.every(
      (word) =>
        text.includes(word) ||
        squeezed(text).includes(squeezed(word) || word) ||
        kind.includes(word) ||
        kindsOf(word).includes(car.bodyType),
    );
  });
}
