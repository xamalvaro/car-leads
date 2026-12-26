import { mayNeedLoan, type Details } from "@/leads/newLead";
import type { Words } from "@/words/words";
import styles from "./FreeList.module.css";

/** Which parts of the list have an answer so far. */
export function ListSoFar({
  details,
  askIncome,
  words,
}: {
  details: Details;
  askIncome: boolean;
  words: Words;
}) {
  const { list } = words;
  const income = (details.incomeRange ?? details.incomeSource) !== null;
  const parts: [name: string, done: boolean][] = [
    [list.parts.tradeIn, details.tradeIn !== null],
  ];
  if (details.payment !== "cash") {
    parts.unshift([list.parts.downPayment, details.downPayment !== null]);
  }
  if (askIncome && mayNeedLoan(details)) parts.unshift([list.parts.income, income]);

  return (
    <ul className={styles.soFar} aria-label={list.myList}>
      {parts.map(([name, done]) => (
        <li key={name} data-done={done || undefined}>
          {name}
          {done && " ✓"}
        </li>
      ))}
    </ul>
  );
}
