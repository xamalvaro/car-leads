import { fill, type Words } from "@/words/words";
import styles from "./QuestionScreen.module.css";
import type { Place } from "./requestSteps";

/** How far along the shopper is. The bar is never quite full, because sending comes last. */
export function Progress({ place: { number, count }, words }: { place: Place; words: Words }) {
  return (
    <div className={styles.progress}>
      <span id="progress">
        {fill(words.questions.progress, { number: String(number), count: String(count) })}
      </span>
      <span className={styles.track}>
        <span className={styles.done} style={{ width: `${(number / (count + 1)) * 100}%` }} />
      </span>
    </div>
  );
}
