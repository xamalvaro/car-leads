"use client";

import { useActionState, useEffect, useId, useRef, type ReactNode } from "react";
import forms from "@/forms/forms.module.css";
import { LANGUAGES, type Language } from "@/language/language";
import { fill, type Words } from "@/words/words";
import type { SaveDealerResult, Warnings } from "./actions";
import { readForm, type Typed } from "./newDealer";

type Props = {
  title: string;
  /** What the fields start with. */
  start: Typed;
  save: (typed: Typed, seen: Warnings) => Promise<SaveDealerResult>;
  buttons: { save: string; anyway: string };
  /** For a form that opens where the admin tapped: its title gets the focus. */
  onCancel?: () => void;
  words: Words["admin"];
  language: Language;
  languageNames: Words["languageNames"];
  /** What happened after saving. */
  news?: ReactNode;
};

/** The fields of one dealer, to add it or to edit it. */
export function DealerForm({
  title, start, save, buttons, onCancel, words, language, languageNames, news,
}: Props) {
  const [{ typed, problems, warnings }, submit, saving] = useActionState(
    async (last: Pick<SaveDealerResult, "problems" | "warnings"> & { typed: Typed }, form: FormData) => {
      const typed = readForm(form);
      const { saved, problems, warnings } = await save(typed, last.warnings);
      return { problems, warnings, typed: saved ? start : typed };
    },
    { typed: start, problems: [], warnings: { usedName: null, emptyZipCodes: [] } },
  );
  const id = useId();
  const heading = useRef<HTMLHeadingElement>(null);
  const opened = !!onCancel;
  useEffect(() => {
    if (opened) heading.current?.focus();
  }, [opened]);

  const list = new Intl.ListFormat(`${language}-US`);
  const alone = problems.find(({ name }) => name === "changedMeanwhile");
  const { usedName, emptyZipCodes } = warnings;
  const warned = usedName !== null || emptyZipCodes.length > 0;

  /** What a field needs to be read together with its hint and its problems. */
  function parts(field: keyof Typed, hint?: string) {
    const found = problems.filter(({ name }) => name.startsWith(field));
    const hintId = `${id}-${field}-hint`;
    const problemId = `${id}-${field}-problem`;
    const describedBy = [hint && hintId, found.length && problemId].filter(Boolean).join(" ");
    return {
      input: {
        id: `${id}-${field}`,
        name: field,
        "aria-invalid": found.length > 0 || undefined,
        "aria-describedby": describedBy || undefined,
      },
      notes: (
        <>
          {hint && <span id={hintId} className={forms.hint}>{hint}</span>}
          {found.length > 0 && (
            <span id={problemId} className={forms.problem}>
              {found
                .map(({ name, wrong = [] }) =>
                  fill(words.problems[name], { wrong: list.format(wrong) }))
                .join(" ")}
            </span>
          )}
        </>
      ),
    };
  }

  const name = parts("name");
  const emails = parts("emails", words.emailsHint);
  const zipCodes = parts("zipCodes", words.zipCodesHint);
  const languages = parts("languages");

  return (
    <section className={forms.band} aria-labelledby={id}>
      <h2 id={id} ref={heading} tabIndex={-1} className={forms.title}>{title}</h2>
      <form action={submit} className={forms.form} noValidate>
        <div className={forms.field}>
          <label className={forms.label} htmlFor={name.input.id}>{words.name}</label>
          <input
            {...name.input} className={forms.input} autoComplete="off" defaultValue={typed.name}
          />
          {name.notes}
        </div>
        <div className={forms.field}>
          <label className={forms.label} htmlFor={emails.input.id}>{words.emails}</label>
          <textarea
            {...emails.input} className={forms.input} rows={1} inputMode="email"
            autoComplete="off" autoCapitalize="none" spellCheck={false}
            defaultValue={typed.emails}
          />
          {emails.notes}
        </div>
        <div className={forms.field}>
          <label className={forms.label} htmlFor={zipCodes.input.id}>{words.zipCodes}</label>
          <textarea
            {...zipCodes.input} className={forms.input} rows={1} autoComplete="off"
            defaultValue={typed.zipCodes}
          />
          {zipCodes.notes}
        </div>
        <fieldset
          className={forms.field} aria-describedby={languages.input["aria-describedby"]}
        >
          <legend className={forms.label}>{words.languages}</legend>
          <div className={forms.choices}>
            {LANGUAGES.map((one) => (
              <label key={one} className={forms.choice}>
                <input
                  type="checkbox" name="languages" value={one}
                  defaultChecked={typed.languages.includes(one)}
                />
                {languageNames[one]}
              </label>
            ))}
          </div>
          {languages.notes}
        </fieldset>
        {(alone || warned) && (
          <div role="alert" className={`${forms.wide} ${forms.problem}`}>
            {alone && <p>{words.problems.changedMeanwhile}</p>}
            {usedName !== null && <p>{fill(words.sameName, { name: usedName })}</p>}
            {emptyZipCodes.length > 0 && (
              <p>{fill(words.emptyZipCodes, { zipCodes: list.format(emptyZipCodes) })}</p>
            )}
          </div>
        )}
        <div className={`${forms.wide} ${forms.buttons}`}>
          <button className={forms.mainButton} disabled={saving}>
            {warned ? buttons.anyway : buttons.save}
          </button>
          {onCancel && (
            <button type="button" className={forms.quietButton} onClick={onCancel}>
              {words.cancel}
            </button>
          )}
        </div>
        {!onCancel && (
          <div role="status" className={`${forms.wide} ${forms.news}`}>{news}</div>
        )}
      </form>
    </section>
  );
}
