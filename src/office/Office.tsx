import type { ReactNode } from "react";
import forms from "@/forms/forms.module.css";
import type { Language } from "@/language/language";
import { signOut } from "@/signIn/actions";
import type { Words } from "@/words/words";
import styles from "./office.module.css";

type Props = {
  language: Language;
  words: Words["signIn"];
  email: string;
  graphs: ReactNode;
  children: ReactNode;
};

/** The frame of the signed-in screens: graphs at the side, the work next to them. */
export function Office({ language, words, email, graphs, children }: Props) {
  return (
    <div className={styles.office} data-fills-window>
      <aside className={styles.side}>
        <div className={styles.sideContent}>
          {graphs}
          <div className={styles.person}>
            <p>
              {words.signedInAs} <strong>{email}</strong>
            </p>
            <form action={signOut.bind(null, language)}>
              <button className={forms.quietButton}>{words.signOut}</button>
            </form>
          </div>
        </div>
      </aside>
      <main className={styles.work}>{children}</main>
    </div>
  );
}
