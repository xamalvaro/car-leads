import forms from "@/forms/forms.module.css";
import type { Language } from "@/language/language";
import type { Words } from "@/words/words";
import { signOut } from "./actions";

type Props = { language: Language; words: Words["signIn"]; email: string };

/** Who is signed in, and the way out. */
export function SignedInBar({ language, words, email }: Props) {
  return (
    <div className={forms.bar}>
      <p>
        {words.signedInAs} <strong>{email}</strong>
      </p>
      <form action={signOut.bind(null, language)}>
        <button className={forms.quietButton}>{words.signOut}</button>
      </form>
    </div>
  );
}
