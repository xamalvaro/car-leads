import type { BodyType, Car } from "./car";
import { COMMON_CARS } from "./commonCars";
import { plain, squeezed } from "./plainText";

type Model = Pick<Car, "make" | "model" | "bodyType">;

/** What the bot understood of the car a shopper typed. */
export type AskedCar = {
  /** The models they named, in stock or not. */
  models: Model[];
  /** Squeezed names of the makes they named. */
  makes: Set<string>;
  bodyTypes: Set<BodyType>;
};

/** Words for a body type, in both languages and without accents. */
const BODY_WORDS: Record<string, BodyType[] | undefined> = {
  suv: ["suv"],
  camioneta: ["suv", "truck"],
  minivan: ["minivan"],
  van: ["minivan", "van"],
  sedan: ["sedan"],
  hatchback: ["hatchback"],
  wagon: ["wagon"],
  vagoneta: ["wagon"],
  coupe: ["coupe"],
  cupe: ["coupe"],
  truck: ["truck"],
  pickup: ["truck"],
  troca: ["truck"],
};
const SHORT_MAKES: Record<string, string> = { chevy: "chevrolet", vw: "volkswagen" };

/** Models that are also a number or an everyday word. Only meant when their make is there too. */
const NEEDS_MAKE = /^(\d+|.|fit|edge|es|is|focus|journey|insight|legacy|venue)$/;
/** An everyday word that is one letter away from a model. */
const NOT_A_TYPO = new Set(["range"]);

const KNOWN_MODELS: Model[] = Object.entries(COMMON_CARS).flatMap(([make, kinds]) =>
  Object.entries(kinds).flatMap(([bodyType, models]) =>
    models.map((model) => ({ make, model, bodyType: bodyType as BodyType })),
  ),
);

/** The kinds of car that one word means, also when it speaks of many. */
export function kindsOf(word: string): BodyType[] {
  const known = [word, word.replace(/s$/, ""), word.replace(/es$/, "")].find((one) => Object.hasOwn(BODY_WORDS, one));
  return (known && BODY_WORDS[known]) || [];
}

/** The model without what only says which version it is: a Silverado 1500 is a Silverado. */
export function baseModel(model: string): string {
  return squeezed(model.replace(/(?<=\S)\s+(\d{4}|hybrid|coupe|sedan)$/i, ""));
}

/** Reads what the shopper typed. Small typing mistakes in a make or model are fine. */
export function readAskedCar(typed: string, stock: Car[]): AskedCar {
  const words = plain(typed).split(/[^a-z0-9]+/).filter(Boolean);
  const phrases = phrasesIn(words);
  const known = [...stock, ...KNOWN_MODELS];
  const makeNames = new Set(known.map(({ make }) => squeezed(make)));

  let makes = [...makeNames].filter((make) => phrases.has(make));
  const modelNames = new Set(known.map(({ model }) => baseModel(model)));
  const isAsked = (name: string, { make }: Model) =>
    phrases.has(name) && (!NEEDS_MAKE.test(name) || makes.includes(squeezed(make)));
  let models = known.filter((car) => isAsked(baseModel(car.model), car) || isAsked(squeezed(car.model), car));

  const unread = words.filter(
    (word) => !makes.includes(word) && !kindsOf(word).length && !(word in SHORT_MAKES) && !NOT_A_TYPO.has(word),
  );
  if (!makes.length) makes = closest(unread, makeNames);
  if (!models.length) {
    const meant = closest(unread.filter((word) => !makeNames.has(word)), modelNames);
    models = known.filter(({ model }) => meant.includes(baseModel(model)));
  }

  return {
    // "Corolla Hatchback" has "Corolla" in it, but only the longer one was meant.
    models: models.filter(
      ({ model }) => !models.some((other) => other.model !== model && other.model.startsWith(`${model} `) && phrases.has(squeezed(other.model))),
    ),
    makes: new Set(makes),
    bodyTypes: new Set([...phrases].flatMap(kindsOf)),
  };
}

/** Every one, two or three words in a row, joined, so that "cr v" finds a CR-V. */
function phrasesIn(words: string[]): Set<string> {
  return new Set(
    words.flatMap((word, index) => [
      SHORT_MAKES[word] ?? word,
      words.slice(index, index + 2).join(""),
      words.slice(index, index + 3).join(""),
    ]),
  );
}

/** The names that are nearly the same as a typed word, such as "camery" for Camry. */
function closest(words: string[], names: Set<string>): string[] {
  const near = words.flatMap((word) =>
    [...names].flatMap((name) => {
      const length = Math.max(word.length, name.length);
      // In short words, one other letter already makes another word.
      if (Math.min(word.length, name.length) < 5) return [];
      const mistakes = mistakesBetween(word, name);
      return mistakes <= (length >= 7 ? 2 : 1) ? [{ name, mistakes }] : [];
    }),
  );
  const fewest = Math.min(...near.map(({ mistakes }) => mistakes));
  return near.filter(({ mistakes }) => mistakes === fewest).map(({ name }) => name);
}

/** How many letters are missing, extra, different or swapped with the next one. */
function mistakesBetween(one: string, other: string): number {
  const rows = [Array.from({ length: other.length + 1 }, (_, column) => column)];
  for (let i = 1; i <= one.length; i += 1) {
    rows.push([i]);
    for (let j = 1; j <= other.length; j += 1) {
      const swapped = i > 1 && j > 1 && one[i - 1] === other[j - 2] && one[i - 2] === other[j - 1];
      rows[i][j] = Math.min(
        rows[i - 1][j] + 1,
        rows[i][j - 1] + 1,
        rows[i - 1][j - 1] + (one[i - 1] === other[j - 1] ? 0 : 1),
        swapped ? rows[i - 2][j - 2] + 1 : Infinity,
      );
    }
  }
  return rows[one.length][other.length];
}
