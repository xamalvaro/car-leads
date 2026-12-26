import { needs, type Details } from "@/leads/newLead";
import styles from "./QuestionScreen.module.css";

/** Where the dealer reaches the shopper. A mobile number stays on one line, so it is easy to check. */
export function ContactShown({
  contactMethod,
  contact,
}: Pick<Details, "contactMethod"> & { contact: string }) {
  return <span className={needs({ contactMethod }).mobile ? styles.number : undefined}>{contact}</span>;
}
