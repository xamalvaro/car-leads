import type { Words } from "@/words/words";
import type { DealerRequest } from "./dealerRequest";
import { PanelButton } from "./PanelButton";
import styles from "./QuestionScreen.module.css";

/** Only says that the request was received. Never a car, a price or that they qualify. */
export function SentScreen({
  sent: { request, loan },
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
      <p id="sent-next">{loan ? words.qualify[request] : words[request]}</p>
      {loan && (
        <p>
          <strong>{words.qualify.notYet}</strong>
        </p>
      )}
      <PanelButton onClick={onAgain}>{words.again}</PanelButton>
    </div>
  );
}
