import { useRef, useState, useTransition } from "react";
import forms from "@/forms/forms.module.css";
import type { Language } from "@/language/language";
import { findDealers } from "@/leads/actions";
import { isZipCode } from "@/leads/newLead";
import { fill, type Words } from "@/words/words";
import { changeDealerRequest, type DealerRequest } from "./dealerRequest";
import { PanelButton } from "./PanelButton";
import styles from "./QuestionScreen.module.css";
import { TextField } from "./TextField";

/** Asks where the shopper is, before any dealer is named. */
export function ZipCodeScreen({
  request: { zipCode, found },
  questions,
  language,
  words,
  onFound,
  onBack,
}: {
  request: DealerRequest;
  /** How many come after this one. */
  questions: number;
  language: Language;
  words: Words;
  onFound: () => void;
  onBack: () => void;
}) {
  const [problem, setProblem] = useState<string | false>(false);
  const [checking, startChecking] = useTransition();
  const form = useRef<HTMLFormElement>(null);
  const outside = found?.language === language && !found.dealers.length;

  function check() {
    if (!isZipCode(zipCode)) {
      setProblem(words.zipCode.problem);
      form.current?.querySelector("input")?.focus();
      return;
    }
    setProblem(false);
    startChecking(async () => {
      try {
        const answer = await findDealers(language, zipCode);
        changeDealerRequest({ found: { ...answer, language } });
        if (answer.dealers.length) onFound();
      } catch {
        setProblem(words.contact.failed);
      }
    });
  }

  return (
    <form
      ref={form}
      className={styles.screen}
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        check();
      }}
    >
      <h1 className={styles.question} tabIndex={-1} aria-describedby="zip-help">
        {words.zipCode.title}
      </h1>
      <p id="zip-help">
        {words.zipCode.help} {fill(words.zipCode.next, { count: String(questions) })}
      </p>
      <TextField
        id="zip"
        label={words.zipCode.label}
        problem={problem}
        inputMode="numeric"
        autoComplete="postal-code"
        maxLength={5}
        value={zipCode}
        onType={(typed) => {
          setProblem(false);
          changeDealerRequest({ zipCode: typed.trim(), found: null });
        }}
      />
      <div role="status" className={forms.news}>
        {outside && (
          <>
            <h2 className={forms.title}>{words.zipCode.outsideTitle}</h2>
            <p className={forms.plain}>{words.zipCode.outside}</p>
          </>
        )}
      </div>
      <div className={styles.navigation}>
        <PanelButton onClick={onBack}>{words.questions.back}</PanelButton>
        {!outside && (
          <PanelButton main submit busy={checking}>
            {words.zipCode.check}
          </PanelButton>
        )}
      </div>
    </form>
  );
}
