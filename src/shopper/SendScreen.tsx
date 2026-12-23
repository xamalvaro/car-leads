import { useRef, useState, useTransition } from "react";
import { flushSync } from "react-dom";
import type { Answers } from "@/budgetPlan/budgetPlan";
import forms from "@/forms/forms.module.css";
import type { Language } from "@/language/language";
import { sendRequest, type FoundDealers } from "@/leads/actions";
import type { TypedRequest } from "@/leads/newLead";
import { fill, type Words } from "@/words/words";
import { rememberedAd } from "./ad";
import { Choice, Choices } from "./Choice";
import { changeDealerRequest, finishDealerRequest, type DealerRequest } from "./dealerRequest";
import { PanelButton } from "./PanelButton";
import { Progress } from "./Progress";
import screen from "./QuestionScreen.module.css";
import { stepToSolve, type RequestStep } from "./requestSteps";
import styles from "./SendScreen.module.css";

/** Problems with the whole request, not with one answer. */
const GENERAL_PROBLEMS = ["dealerGone", "formChanged", "tooMany"] as const;

/** Names the dealer, asks for consent and sends the request. */
export function SendScreen({
  request: { zipCode, dealerId, details, problems },
  steps,
  found: { dealers },
  answers,
  language,
  words: allWords,
  onCodeSent,
  onSent,
  onSolve,
  onBack,
}: {
  request: DealerRequest;
  steps: readonly RequestStep[];
  found: FoundDealers;
  answers: Answers;
  language: Language;
  words: Words;
  onCodeSent: () => void;
  onSent: () => void;
  /** Opens the step where a problem can be solved. */
  onSolve: (step: RequestStep) => void;
  onBack: () => void;
}) {
  const { contact: words, questions } = allWords;
  const [agreed, setAgreed] = useState(false);
  const [trap, setTrap] = useState("");
  const [failed, setFailed] = useState(false);
  const [sending, startSending] = useTransition();
  const box = useRef<HTMLInputElement>(null);

  const dealer = dealers.find(({ id }) => id === dealerId) ?? dealers[0];
  const forDealer = (phrase: string) => fill(phrase, { dealer: dealer.name });
  const generalProblem = GENERAL_PROBLEMS.find((name) => problems.includes(name));
  const general = failed ? words.failed : generalProblem && words.problems[generalProblem];
  const noConsent = problems.includes("consent");

  function send() {
    const typed: TypedRequest = {
      zipCode,
      dealerId: dealer.id,
      details,
      answers,
      ad: rememberedAd(),
      agreed,
      consentShown: forDealer(words.consent),
      website: trap,
    };
    setFailed(false);
    startSending(async () => {
      try {
        const result = await sendRequest(language, typed, null);
        if (result.status === "problems") {
          flushSync(() => changeDealerRequest({ problems: result.problems }));
          const step = stepToSolve(result.problems);
          if (step !== "send") onSolve(step);
          else if (result.problems.includes("consent")) box.current?.focus();
        } else if (result.status === "codeSent") {
          changeDealerRequest({
            problems: [],
            waiting: { request: typed, mobile: result.mobile, dealer: dealer.name },
          });
          onCodeSent();
        } else {
          finishDealerRequest({ dealer: dealer.name, request: details.request ?? "call" });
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
      <h1 className={screen.question} tabIndex={-1} aria-describedby="progress">
        {forDealer(words.title)}
      </h1>

      {dealers.length > 1 && (
        <div
          role="group"
          className={forms.field}
          aria-labelledby="dealer-title"
          aria-describedby="dealer-hint"
        >
          <h2 id="dealer-title" className={styles.title}>
            {words.whichDealer}
          </h2>
          <Choices>
            {dealers.map(({ id, name }) => (
              <Choice
                key={id}
                label={name}
                selected={id === dealer.id}
                onClick={() => {
                  if (id === dealer.id) return;
                  changeDealerRequest({
                    dealerId: id,
                    problems: problems.filter((name) => name !== "dealerGone"),
                  });
                  // They agreed to be contacted by the other one
                  setAgreed(false);
                }}
              />
            ))}
          </Choices>
          <p id="dealer-hint" className={forms.hint}>
            {words.whichDealerHelp}
          </p>
        </div>
      )}

      <ul className={styles.next}>
        <li>{forDealer(words.next.only)}</li>
        <li>{words.next.start}</li>
        <li>{words.next.stop}</li>
      </ul>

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
            aria-describedby={noConsent ? "consent-problem why-sold" : "why-sold"}
            onChange={(event) => {
              setAgreed(event.target.checked);
              changeDealerRequest({ problems: problems.filter((name) => name !== "consent") });
            }}
          />
          <span>{forDealer(words.consent)}</span>
        </label>
        {noConsent && (
          <p id="consent-problem" className={forms.problem}>
            {words.problems.consent}
          </p>
        )}
        <p id="why-sold" className={forms.hint}>
          {forDealer(words.whySold)}
        </p>
      </div>

      {general && (
        <p role="alert" className={forms.problem}>
          {general}
        </p>
      )}
      <div className={screen.navigation}>
        <PanelButton onClick={onBack}>{questions.back}</PanelButton>
        <PanelButton main submit busy={sending}>
          {words.send}
        </PanelButton>
      </div>
    </form>
  );
}
