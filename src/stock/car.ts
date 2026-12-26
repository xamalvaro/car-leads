export const BODY_TYPES = [
  "suv", "minivan", "sedan", "hatchback", "wagon", "coupe", "truck", "van",
] as const;

export type BodyType = (typeof BODY_TYPES)[number];

/** One car a dealer has for sale. */
export type Car = {
  /** The dealer's own stock number. No two cars in one stock share it. */
  id: string;
  year: number;
  make: string;
  model: string;
  trim: string | null;
  bodyType: BodyType;
  miles: number;
  /** Whole dollars, with the dealership's own fees. Taxes and government fees are extra. */
  price: number;
};

export function carName({ year, make, model, trim }: Car) {
  return [year, make, model, trim].filter(Boolean).join(" ");
}

/** Both languages write miles the way they are written in the United States. */
export function formatMiles(miles: number) {
  return miles.toLocaleString("en-US");
}
