/** Both languages write dollars the way they are written in the United States. */
export function formatDollars(amount: number) {
  return `$${amount.toLocaleString("en-US")}`;
}
