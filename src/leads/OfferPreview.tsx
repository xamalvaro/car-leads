import forms from "@/forms/forms.module.css";
import type { Language } from "@/language/language";
import { fill, type Words } from "@/words/words";
import styles from "./carPicks.module.css";

type Props = {
  /** The message in any language. */
  messageIn: (language: Language) => string;
  /** The shopper's language. */
  language: Language;
  /** The salesperson's language. */
  pageLanguage: Language;
  words: Words;
};

/** The message as the shopper reads it, and folded below it what it says, for a salesperson who reads another language. */
export function OfferPreview({
  messageIn, language, pageLanguage, words: { carPicks, languageNames },
}: Props) {
  return (
    <div className={styles.preview}>
      <h2 className={forms.title}>{carPicks.messageTitle}</h2>
      <p className={styles.quiet}>
        {fill(carPicks.messageLanguage, { language: languageNames[language] })}
      </p>
      <p className={styles.message} lang={language}>{messageIn(language)}</p>
      {language !== pageLanguage && (
        <details>
          <summary>{fill(carPicks.messageMeaning, { language: languageNames[pageLanguage] })}</summary>
          <p className={styles.message}>{messageIn(pageLanguage)}</p>
        </details>
      )}
    </div>
  );
}
