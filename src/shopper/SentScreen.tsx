import type { Language } from "@/language/language";
import { fill, type Words } from "@/words/words";
import { ContactEmail } from "./ContactEmail";
import { ContactShown } from "./ContactShown";
import { dayName } from "./dayName";
import type { SentRequest } from "./dealerRequest";
import { PanelButton } from "./PanelButton";
import styles from "./QuestionScreen.module.css";

/** Confirms that the request was received, and says how the dealer will get in touch. */
export function SentScreen({
  sent: { request, contactMethod, contact, visitDay, loan },
  language,
  words: { sent: words },
  onAgain,
}: {
  sent: SentRequest;
  language: Language;
  words: Words;
  onAgain: () => void;
}) {
  const visit = visitDay
    ? fill(words.visitDay, { day: dayName(visitDay, language) })
    : words.visit;
  const [before, after] = words[contactMethod ?? "call"].split("{contact}");
  return (
    <div className={styles.screen}>
      <h1 className={styles.question} tabIndex={-1} aria-describedby="sent-next">
        {words.title}
      </h1>
      <p id="sent-next">
        {before}
        <ContactShown contactMethod={contactMethod} contact={contact} />
        {after}
        {request === "visit" && ` ${visit}`}
        {loan && ` ${words.qualify.talk}`}
      </p>
      {loan && (
        <p>
          <strong>{words.qualify.notYet}</strong>
        </p>
      )}
      <p>
        {words.change} <ContactEmail start={words.changeEmail} />
      </p>
      <PanelButton onClick={onAgain}>{words.again}</PanelButton>
    </div>
  );
}
