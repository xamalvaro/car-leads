"use client";

import { useActionState } from "react";
import forms from "@/forms/forms.module.css";
import type { Words } from "@/words/words";

type Props = {
  words: Words["signIn"];
  expired: boolean;
  /** Must come from the page. Binding it in here hangs the server when a form is
      sent before scripts load, because every render would make a new action. */
  requestLink: (sent: boolean, form: FormData) => Promise<boolean>;
};

/** Asks for an email, then says to check it. The form stays, in case of a typing mistake. */
export function SignInForm({ words, expired, requestLink }: Props) {
  const [sent, send, sending] = useActionState(requestLink, false);

  return (
    <>
      <div role="status" className={forms.news}>
        {sent && (
          <>
            <h2 className={forms.title}>{words.sentTitle}</h2>
            <p className={forms.plain}>{words.sent}</p>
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
      {!sent && <p className={forms.hint}>{words.linkLasts}</p>}
    </>
  );
}
