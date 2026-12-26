import { CONTACT_EMAIL } from "@/words/names";
import styles from "./About.module.css";

/** Our own address, as a link that opens an email, with a subject and lines to complete if given. */
export function ContactEmail({ start }: { start?: { subject: string; lines: Record<string, string> } }) {
  const filledIn =
    start &&
    `?subject=${encodeURIComponent(start.subject)}&body=${encodeURIComponent(
      Object.values(start.lines).map((line) => `${line} `).join("\r\n\r\n"),
    )}`;
  return (
    <a className={styles.email} href={`mailto:${CONTACT_EMAIL}${filledIn ?? ""}`}>
      {CONTACT_EMAIL}
    </a>
  );
}
