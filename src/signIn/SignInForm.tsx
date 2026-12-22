"use client";

import { useActionState } from "react";
import forms from "@/forms/forms.module.css";
import type { Language } from "@/language/language";
import type { Words } from "@/words/words";
import { requestSignInLink } from "./actions";

type Props = { language: Language; words: Words["signIn"]; expired: boolean };

/** Asks for an email, then says to check it. The form stays, in case of a typing mistake. */
export function SignInForm({ language, words, expired }: Props) {
  const [sent, send, sending] = useActionState(requestSignInLink.bind(null, language), false);

  return (
    <div className={forms.panel}>
      <div role="status">
        {sent && (
          <>
            <h2 className={forms.title}>{words.sentTitle}</h2>
            <p>{words.sent}</p>
          </>
        )}
      </div>
      {!sent && expired && <p className={forms.problem}>{words.expired}</p>}
      {!sent && <p>{words.intro}</p>}
      <form action={send} className={forms.form}>
        <label className={forms.field}>
          <span className={forms.label}>{words.email}</span>
          <input
            className={forms.input}
            type="email"
            name="email"
            autoComplete="email"
            maxLength={254}
            required
          />
        </label>
        <button className={forms.mainButton} disabled={sending}>
          {words.send}
        </button>
      </form>
    </div>
  );
}
