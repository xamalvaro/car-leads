import type { Picked } from "@/stock/pickCars";
import type { Words } from "@/words/words";
import styles from "./carPicks.module.css";

type Props = {
  counts: Picked["counts"];
  /** How many cars are on the page now. */
  picked: number;
  hasRange: boolean;
  words: Words["carPicks"]["counts"];
};

/** From every car in stock to the ones picked, step by step. */
export function PickCounts({ counts, picked, hasRange, words }: Props) {
  const steps = [
    [counts.inStock, words.inStock],
    ...(hasRange ? [[counts.inRange, words.inRange]] : []),
    [counts.fitting, words.fitting],
    [picked, words.picked],
  ];
  return (
    <ol className={styles.counts}>
      {steps.map(([count, label]) => (
        <li key={label}>
          <strong>{count}</strong> {label}
        </li>
      ))}
    </ol>
  );
}
