import { CONTACT_EMAIL } from "@/words/names";
import styles from "./About.module.css";

/** Our own address, as a link that opens an email. */
export function ContactEmail() {
  return (
    <a className={styles.email} href={`mailto:${CONTACT_EMAIL}`}>
      {CONTACT_EMAIL}
    </a>
  );
}
