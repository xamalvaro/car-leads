import type { Words } from "@/words/words";
import type { DealerRequest } from "./dealerRequest";
import { PanelButton } from "./PanelButton";
import styles from "./QuestionScreen.module.css";

/** Only says that the request was received. Never a car or a price. */
export function SentScreen({
  sent: { request },
  words: { sent: words },
  onAgain,
}: {
  sent: NonNullable<DealerRequest["sent"]>;
  words: Words;
  onAgain: () => void;
}) {
  return (
    <div className={styles.screen}>
      <h1 className={styles.question} tabIndex={-1} aria-describedby="sent-next">
        {words.title}
      </h1>
      <p id="sent-next">{words[request]}</p>
      <PanelButton onClick={onAgain}>{words.again}</PanelButton>
    </div>
  );
}
