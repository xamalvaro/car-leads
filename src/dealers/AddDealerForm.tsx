"use client";

import { useActionState } from "react";
import forms from "@/forms/forms.module.css";
import { LANGUAGES } from "@/language/language";
import type { Words } from "@/words/words";
import { submitNewDealer, type AddDealerResult } from "./actions";
import type { Problem } from "./newDealer";

const EMPTY: AddDealerResult = {
  added: false,
  problems: [],
  typed: { name: "", email: "", zipCodes: "", languages: [] },
};

type Props = { words: Words["admin"]; languageNames: Words["languageNames"] };

export function AddDealerForm({ words, languageNames }: Props) {
  const [{ added, problems, typed }, submit, saving] = useActionState(submitNewDealer, EMPTY);

  /** The problem to show with a field, tied to it for screen readers. */
  function problemWith(field: string, ...possible: Problem[]) {
    const problem = possible.find((name) => problems.includes(name));
    const id = `${field}-problem`;
    return {
      describes: problem && { "aria-invalid": true, "aria-describedby": id },
      message: problem && (
        <span id={id} className={forms.problem}>
          {words.problems[problem]}
        </span>
      ),
    };
  }

  const name = problemWith("name", "name");
  const email = problemWith("email", "email", "emailTaken");
  const zipCodes = problemWith("zipCodes", "zipCodes");
  const languages = problemWith("languages", "languages");

  return (
    <section className={forms.band} aria-labelledby="add-dealer">
      <h2 id="add-dealer" className={forms.title}>
        {words.addTitle}
      </h2>
      <form action={submit} className={forms.form} noValidate>
        <div className={forms.field}>
          <label className={forms.label} htmlFor="name">{words.name}</label>
          <input
            className={forms.input} id="name" name="name" autoComplete="off"
            defaultValue={typed.name} {...name.describes}
          />
          {name.message}
        </div>
        <div className={forms.field}>
          <label className={forms.label} htmlFor="email">{words.email}</label>
          <input
            className={forms.input} id="email" name="email" type="email" autoComplete="off"
            defaultValue={typed.email} {...email.describes}
          />
          {email.message}
        </div>
        <div className={forms.field}>
          <label className={forms.label} htmlFor="zipCodes">{words.zipCodes}</label>
          <input
            className={forms.input} id="zipCodes" name="zipCodes" inputMode="text"
            autoComplete="off" defaultValue={typed.zipCodes}
            aria-invalid={zipCodes.describes?.["aria-invalid"]}
            aria-describedby={["zipCodes-hint", zipCodes.describes?.["aria-describedby"]]
              .filter(Boolean).join(" ")}
          />
          <span id="zipCodes-hint" className={forms.hint}>{words.zipCodesHint}</span>
          {zipCodes.message}
        </div>
        <fieldset className={forms.field} aria-describedby={languages.describes?.["aria-describedby"]}>
          <legend className={forms.label}>{words.languages}</legend>
          <div className={forms.choices}>
            {LANGUAGES.map((language) => (
              <label key={language} className={forms.choice}>
                <input
                  type="checkbox" name="languages" value={language}
                  defaultChecked={typed.languages.includes(language)}
                />
                {languageNames[language]}
              </label>
            ))}
          </div>
          {languages.message}
        </fieldset>
        <button className={forms.mainButton} disabled={saving}>{words.add}</button>
        <p role="status" className={forms.news}>{added && words.added}</p>
      </form>
    </section>
  );
}
