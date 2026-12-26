import forms from "@/forms/forms.module.css";
import type { Language } from "@/language/language";
import { fill, type Words } from "@/words/words";
import styles from "./carPicks.module.css";

type Props = { message: string; language: Language; words: Words };

/** The message as the shopper reads it, in the shopper's language. */
export function OfferPreview({ message, language, words: { carPicks, languageNames } }: Props) {
  return (
    <div className={styles.preview}>
      <h2 className={forms.title}>{carPicks.messageTitle}</h2>
      <p className={styles.quiet}>
        {fill(carPicks.messageLanguage, { language: languageNames[language] })}
      </p>
      <p className={styles.message} lang={language}>{message}</p>
    </div>
  );
}
