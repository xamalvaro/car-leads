"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Answers } from "@/budgetPlan/budgetPlan";
import { isComplete, QUESTIONS, type Question } from "@/budgetPlan/questions";
import { CarScene } from "@/cars/CarScene";
import type { CarUse } from "@/cars/carUse";
import type { Language } from "@/language/language";
import { motionTime } from "@/theme/motion";
import { wordsFor } from "@/words/words";
import { rememberAd } from "./ad";
import { currentAnswers, saveAnswer, useAnswers } from "./answers";
import { CodeScreen } from "./CodeScreen";
import { ContactScreen } from "./ContactScreen";
import { changeDealerRequest, useDealerRequest } from "./dealerRequest";
import { Landing } from "./Landing";
import { PlanScreen } from "./PlanScreen";
import { QuestionScreen } from "./QuestionScreen";
import { SentScreen } from "./SentScreen";
import styles from "./ShopperFlow.module.css";
import {
  nextStep,
  previousStep,
  stepToShow,
  type Step,
} from "./steps";
import { ZipCodeScreen } from "./ZipCodeScreen";

/** The shopper's visit: a parked car, five more questions, their plan, then a dealer. */
export function ShopperFlow({ language }: { language: Language }) {
  // The prerendered page has no query, so it always shows the landing page.
  return (
    <Suspense
      fallback={
        <Landing
          words={wordsFor(language)}
          onChoose={() => {}}
          onNext={() => {}}
        />
      }
    >
      <Steps language={language} />
    </Suspense>
  );
}

function Steps({ language }: { language: Language }) {
  const words = wordsFor(language);
  const answers = useAnswers();
  const query = useSearchParams();
  const request = useDealerRequest();
  // Which dealers fit depends on the language, so a change of language asks again
  const found = request.found?.language === language ? request.found : null;
  const step = stepToShow(query.get("step"), answers, {
    dealersFound: !!found?.dealers.length,
    codeSent: !!request.waiting,
    sent: !!request.sent,
  });
  const { advance, stay } = useStepChange(step);
  // Where the tapped car was on the landing page, until it has driven in
  const [drivingFrom, setDrivingFrom] = useState<DOMRect | null>(null);

  useEffect(() => rememberAd(new URLSearchParams(query)), [query]);

  function chooseCar(use: CarUse, car: DOMRect) {
    saveAnswer("carUse", use);
    setDrivingFrom(car);
    openStep(nextStep(currentAnswers()));
  }

  function answer<Q extends Question>(question: Q, value: Answers[Q]) {
    saveAnswer(question, value);
    advance(motionTime("--motion-answer"));
  }

  // Later steps are only reachable with a car chosen
  if (step === "carUse" || !answers.carUse) {
    return (
      <Landing
        words={words}
        carUse={answers.carUse}
        onChoose={chooseCar}
        onNext={() => openStep(nextStep(answers))}
      />
    );
  }

  return (
    <main
      className={step === "contact" ? `${styles.flow} ${styles.wide}` : styles.flow}
      data-fills-window
      data-under-sky
    >
      <CarScene
        use={answers.carUse}
        answers={answers}
        language={language}
        words={words}
        lookAt={isAsking(step) ? step : null}
        small={step === "contact"}
        leaving={step === "sent"}
        drivingFrom={drivingFrom}
        onArrived={() => setDrivingFrom(null)}
      />
      <div
        className={
          step === "plan" ? `${styles.panel} ${styles.plan}` : styles.panel
        }
      >
        {isAsking(step) && (
          <QuestionScreen
            key={step}
            question={step}
            answers={answers}
            words={words}
            onAnswer={answer}
            onTyping={stay}
            onBack={() => openStep(previousStep(step, answers))}
            onNext={() => openStep(nextStep(answers))}
          />
        )}
        {step === "plan" && isComplete(answers) && (
          <PlanScreen
            answers={answers}
            words={words}
            onChange={openStep}
            onFindDealer={() => {
              // Asking once more, after an earlier request was sent
              changeDealerRequest({ sent: null });
              openStep("zipCode");
            }}
          />
        )}
        {step === "zipCode" && (
          <ZipCodeScreen
            request={request}
            language={language}
            words={words}
            onFound={() => openStep("contact")}
            onBack={() => openStep("plan")}
          />
        )}
        {step === "contact" && isComplete(answers) && found && (
          <ContactScreen
            request={request}
            found={found}
            answers={answers}
            language={language}
            words={words}
            onCodeSent={() => openStep("code")}
            onSent={() => openStep("sent")}
            onBack={() => openStep("zipCode")}
          />
        )}
        {step === "code" && request.waiting && (
          <CodeScreen
            waiting={request.waiting}
            language={language}
            words={words}
            onSent={() => openStep("sent")}
            onBack={() => openStep("contact")}
          />
        )}
        {step === "sent" && request.sent && (
          <SentScreen sent={request.sent} words={words} onPlan={() => openStep("plan")} />
        )}
      </div>
    </main>
  );
}

/** Whether this step is a question about the car, after the landing page. */
function isAsking(step: Step): step is Exclude<Question, "carUse"> {
  return step !== "carUse" && QUESTIONS.some((question) => question === step);
}

/** Puts the step in the address, so the browser's Back button works. */
function openStep(step: Step) {
  const query = new URLSearchParams(window.location.search);
  if (step === "carUse") query.delete("step");
  else query.set("step", step);
  const search = query.size ? `?${query}` : "";
  window.history.pushState(null, "", `${window.location.pathname}${search}`);
}

/** Starts each new step at the top, with its heading read out. */
function useStepChange(step: Step) {
  const shown = useRef(step);
  const waiting = useRef<number | undefined>(undefined);

  useLayoutEffect(() => {
    if (shown.current === step) return;
    shown.current = step;
    window.scrollTo(0, 0);
    document
      .querySelector<HTMLElement>("main h1")
      ?.focus({ preventScroll: true });
  }, [step]);

  // Leaving by another route, such as the browser's Back button, cancels the
  // wait. A plain effect may run late, and cancel the answer after this one.
  useLayoutEffect(() => () => window.clearTimeout(waiting.current), [step]);

  /** Moves on once the answer has appeared on the car. A second tap restarts it. */
  function advance(delay: number) {
    stay();
    waiting.current = window.setTimeout(
      () => openStep(nextStep(currentAnswers())),
      delay,
    );
  }

  /** Stays here after all, because the shopper is still answering. */
  function stay() {
    window.clearTimeout(waiting.current);
  }

  return { advance, stay };
}
