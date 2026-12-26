import type { Words } from "@/words/words";
import { ContactEmail } from "./ContactEmail";
import styles from "./SentBefore.module.css";

/** Says that they already sent a request, and how to change that one. */
export function SentBefore({ words: { contact, sent } }: { words: Words }) {
  return (
    <p id="sent-before" className={styles.before}>
      <strong>{contact.sentBefore}</strong> {contact.changeFirst} <ContactEmail start={sent.changeEmail} />
    </p>
  );
}
