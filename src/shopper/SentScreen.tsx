import { fill, type Words } from "@/words/words";
import type { DealerRequest } from "./dealerRequest";
import { PanelButton } from "./PanelButton";
import styles from "./QuestionScreen.module.css";

/** Only says that the request was received, and by whom. Never a car or a price. */
export function SentScreen({
  sent: { dealer, request },
  words: { sent: words },
  onPlan,
}: {
  sent: NonNullable<DealerRequest["sent"]>;
  words: Words;
  onPlan: () => void;
}) {
  return (
    <div className={styles.screen}>
      <h1 className={styles.question} tabIndex={-1} aria-describedby="sent-next">
        {words.title}
      </h1>
      <p id="sent-next">{fill(words[request], { dealer })}</p>
      <PanelButton onClick={onPlan}>{words.seePlan}</PanelButton>
    </div>
  );
}
