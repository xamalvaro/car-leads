import { useRef, useState, useTransition } from "react";
import forms from "@/forms/forms.module.css";
import type { Language } from "@/language/language";
import { findDealers } from "@/leads/actions";
import { isZipCode } from "@/leads/newLead";
import { fill, type Words } from "@/words/words";
import { changeDealerRequest, type DealerRequest } from "./dealerRequest";
import { PanelButton } from "./PanelButton";
import styles from "./QuestionScreen.module.css";
import { REQUEST_LENGTH } from "./requestSteps";
import { TextField } from "./TextField";

/** Asks where the shopper is, before any dealer is named. */
export function ZipCodeScreen({
  request: { zipCode, found },
  language,
  words,
  onFound,
  onBack,
}: {
  request: DealerRequest;
  language: Language;
  words: Words;
  onFound: () => void;
  onBack: () => void;
}) {
  const [problem, setProblem] = useState<string | false>(false);
  const [checking, startChecking] = useTransition();
  const form = useRef<HTMLFormElement>(null);
  // Typing another one leaves the ZIP code they had alone, until we know that a dealer serves it
  const hadDealers = !!found?.dealers.length;
  const [typed, setTyped] = useState(zipCode);
  const [outside, setOutside] = useState(false);

  function check() {
    if (!isZipCode(typed)) {
      setProblem(words.zipCode.problem);
      form.current?.querySelector("input")?.focus();
      return;
    }
    setProblem(false);
    startChecking(async () => {
      try {
        const answer = await findDealers(language, typed);
        const inArea = !!answer.dealers.length;
        if (inArea || !hadDealers) changeDealerRequest({ zipCode: typed, found: { ...answer, language } });
        setOutside(!inArea);
        if (inArea) onFound();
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
        {words.zipCode.help} {fill(words.zipCode.next, { count: String(REQUEST_LENGTH) })}
      </p>
      <TextField
        id="zip"
        label={words.zipCode.label}
        problem={problem}
        inputMode="numeric"
        autoComplete="postal-code"
        maxLength={5}
        value={typed}
        onType={(text) => {
          const zipCode = text.trim();
          setProblem(false);
          setOutside(false);
          setTyped(zipCode);
          if (!hadDealers) changeDealerRequest({ zipCode, found: null });
        }}
      />
      <div role="status" className={forms.news}>
        {outside && (
          <>
            <h2 className={forms.title}>{words.zipCode.outsideTitle}</h2>
            <p className={forms.plain}>{words.zipCode.outside}</p>
            <p className={forms.plain}>{words.zipCode.another}</p>
          </>
        )}
      </div>
      <div className={styles.navigation}>
        <PanelButton onClick={onBack}>{words.questions.back}</PanelButton>
        <PanelButton main submit busy={checking}>
          {words.zipCode.check}
        </PanelButton>
      </div>
    </form>
  );
}
