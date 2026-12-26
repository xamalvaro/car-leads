import { useRef, useState, useTransition } from "react";
import { flushSync } from "react-dom";
import forms from "@/forms/forms.module.css";
import type { Language } from "@/language/language";
import { sendRequest, type FoundDealers } from "@/leads/actions";
import { mayNeedLoan, type TypedRequest } from "@/leads/newLead";
import type { Words } from "@/words/words";
import { rememberedAd } from "./ad";
import { ContactEmail } from "./ContactEmail";
import { changeDealerRequest, finishDealerRequest, type DealerRequest } from "./dealerRequest";
import { PanelButton } from "./PanelButton";
import { Progress } from "./Progress";
import screen from "./QuestionScreen.module.css";
import { stepToSolve, type RequestStep } from "./requestSteps";
import styles from "./SendScreen.module.css";
import { SendSummary } from "./SendSummary";

/** Problems with the whole request, not with one answer. */
const GENERAL_PROBLEMS = ["dealerGone", "formChanged", "tooMany"] as const;

/** Asks for consent and sends the request. */
export function SendScreen({
  request: { carUse, zipCode, details, problems, sentBefore },
  steps,
  found: {
    dealers: [dealer],
  },
  language,
  words: allWords,
  onSent,
  onSolve,
  onCorrect,
  onBack,
}: {
  request: DealerRequest;
  steps: readonly RequestStep[];
  found: FoundDealers;
  language: Language;
  words: Words;
  onSent: () => void;
  /** Opens the step where a problem can be solved. */
  onSolve: (step: RequestStep) => void;
  /** Opens a step to change its answer. */
  onCorrect: (step: RequestStep) => void;
  onBack: () => void;
}) {
  const { contact: words, questions } = allWords;
  const [agreed, setAgreed] = useState(false);
  const [trap, setTrap] = useState("");
  const [failed, setFailed] = useState(false);
  const [sending, startSending] = useTransition();
  const box = useRef<HTMLInputElement>(null);

  const generalProblem = GENERAL_PROBLEMS.find((name) => problems.includes(name));
  const general = failed ? words.failed : generalProblem && words.problems[generalProblem];
  const loan = mayNeedLoan(details);
  const noConsent = problems.includes("consent");

  function send() {
    const typed: TypedRequest = {
      zipCode,
      dealerId: dealer.id,
      carUse: carUse!,
      details,
      ad: rememberedAd(),
      agreed,
      consentShown: words.consent,
      website: trap,
    };
    setFailed(false);
    startSending(async () => {
      try {
        const result = await sendRequest(language, typed);
        if (result.status === "problems") {
          flushSync(() => changeDealerRequest({ problems: result.problems }));
          const step = stepToSolve(result.problems);
          if (step !== "send") onSolve(step);
          else if (result.problems.includes("consent")) box.current?.focus();
        } else {
          finishDealerRequest();
          onSent();
        }
      } catch {
        setFailed(true);
      }
    });
  }

  return (
    <form
      className={screen.screen}
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        send();
      }}
    >
      <Progress
        number={steps.length}
        count={steps.length}
        share={steps.length / (steps.length + 1)}
        words={allWords}
      />
      <h1 className={screen.question} tabIndex={-1} aria-describedby={sentBefore ? "progress sent-before" : "progress"}>
        {loan ? words.qualify.title : words.title}
      </h1>

      {sentBefore && (
        <p id="sent-before" className={styles.before}>
          <strong>{words.sentBefore}</strong> {words.changeFirst} <ContactEmail />
        </p>
      )}
      <SendSummary details={details} language={language} words={allWords} onCorrect={onCorrect} />
      <p className={styles.next}>
        {loan ? words.qualify.who : words.next.who} {words.next.offer} {words.next.stop}
        {loan && ` ${words.qualify.credit}`}
      </p>

      {/* A program that fills in every field gives itself away here */}
      <div aria-hidden="true" className={styles.trap}>
        <input
          name="leave-empty"
          tabIndex={-1}
          autoComplete="off"
          value={trap}
          onChange={(event) => setTrap(event.target.value)}
        />
      </div>

      <div className={styles.consent} data-wrong={noConsent ? "" : undefined}>
        <label className={styles.agree}>
          <input
            ref={box}
            type="checkbox"
            checked={agreed}
            aria-invalid={noConsent || undefined}
            aria-describedby={noConsent ? "consent-problem" : undefined}
            onChange={(event) => {
              setAgreed(event.target.checked);
              changeDealerRequest({ problems: problems.filter((name) => name !== "consent") });
            }}
          />
          <span>{words.consent}</span>
        </label>
        {noConsent && (
          <p id="consent-problem" className={forms.problem}>
            {words.problems.consent}
          </p>
        )}
      </div>

      {general && (
        <p role="alert" className={forms.problem}>
          {general}
        </p>
      )}
      <div className={screen.navigation}>
        <PanelButton onClick={onBack}>{questions.back}</PanelButton>
        <PanelButton main submit busy={sending}>
          {loan ? words.qualify.send : words.send}
        </PanelButton>
      </div>
    </form>
  );
}
