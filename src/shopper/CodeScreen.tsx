import { useRef, useState, useTransition } from "react";
import forms from "@/forms/forms.module.css";
import type { Language } from "@/language/language";
import { sendRequest } from "@/leads/actions";
import { fill, type Words } from "@/words/words";
import { finishDealerRequest, type DealerRequest } from "./dealerRequest";
import { PanelButton } from "./PanelButton";
import styles from "./QuestionScreen.module.css";
import { TextField } from "./TextField";

/** Checks the mobile number with the code we texted, then sends the request. */
export function CodeScreen({
  waiting: { request, mobile, dealer },
  language,
  words,
  onSent,
  onBack,
}: {
  waiting: NonNullable<DealerRequest["waiting"]>;
  language: Language;
  words: Words;
  onSent: () => void;
  onBack: () => void;
}) {
  const { code: phrases, contact, questions } = words;
  const [typed, setTyped] = useState("");
  const [problem, setProblem] = useState<string | false>(false);
  const [news, setNews] = useState("");
  const [sending, startSending] = useTransition();
  const form = useRef<HTMLFormElement>(null);

  function showProblem(text: string) {
    setProblem(text);
    form.current?.querySelector("input")?.focus();
  }

  /** Without a code, this texts a new one. */
  function send(code: string | null) {
    setProblem(false);
    setNews("");
    startSending(async () => {
      try {
        const result = await sendRequest(language, request, code);
        if (result.status === "saved") {
          finishDealerRequest({ dealer, request: request.details.request ?? "call" });
          onSent();
        } else if (result.status === "codeSent") {
          setTyped("");
          setNews(phrases.sentAgain);
        } else if (result.status === "wrongCode") {
          showProblem(phrases.wrong);
        } else {
          const tooMany = result.problems.includes("tooMany");
          showProblem(tooMany ? contact.problems.tooMany : phrases.changed);
        }
      } catch {
        showProblem(contact.failed);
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
        send(typed);
      }}
    >
      <h1 className={styles.question} tabIndex={-1} aria-describedby="code-help">
        {phrases.title}
      </h1>
      <p id="code-help">{fill(phrases.help, { mobile })}</p>
      <TextField
        id="code"
        label={phrases.label}
        problem={problem}
        inputMode="numeric"
        autoComplete="one-time-code"
        value={typed}
        onType={(code) => {
          setTyped(code);
          setProblem(false);
        }}
      />
      <p role="status" className={forms.news}>
        {news}
      </p>
      <PanelButton main submit busy={sending}>
        {phrases.confirm}
      </PanelButton>
      <p>{phrases.noText}</p>
      <div className={styles.navigation}>
        <PanelButton onClick={onBack}>{questions.back}</PanelButton>
        <PanelButton busy={sending} onClick={() => send(null)}>
          {phrases.again}
        </PanelButton>
      </div>
    </form>
  );
}
