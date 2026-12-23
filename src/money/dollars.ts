/** Whole dollars, never below zero. */
export const MAX_DOLLARS = 99_999;

export function isDollars(value: unknown): value is number {
  return Number.isInteger(value) && Number(value) >= 0 && Number(value) <= MAX_DOLLARS;
}

/** Both languages write dollars the way they are written in the United States. */
export function formatDollars(amount: number) {
  return `$${amount.toLocaleString("en-US")}`;
}

/** Reads what a shopper typed, such as "400", "$1,200" or "400.50". */
export function parseDollars(typed: string): number | null {
  const match = /^\$?(\d{1,3}(?:[.,]\d{3})+|\d+)(?:[.,](\d{0,2}))?$/.exec(
    typed.replace(/\s/g, ""),
  );
  if (!match) return null;
  const [, dollars, cents = ""] = match;
  const amount = Math.round(
    Number(`${dollars.replace(/[.,]/g, "")}.${cents || "0"}`),
  );
  return isDollars(amount) ? amount : null;
}
