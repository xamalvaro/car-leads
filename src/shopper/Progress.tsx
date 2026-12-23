import { fill, type Words } from "@/words/words";
import styles from "./QuestionScreen.module.css";

/** How far along the shopper is. `share` is the part of the bar that is full, from 0 to 1. */
export function Progress({
  number,
  count,
  share,
  words,
}: {
  number: number;
  count: number;
  share: number;
  words: Words;
}) {
  return (
    <div className={styles.progress}>
      <span id="progress">
        {fill(words.questions.progress, { number: String(number), count: String(count) })}
      </span>
      <span className={styles.track}>
        <span className={styles.done} style={{ width: `${share * 100}%` }} />
      </span>
    </div>
  );
}
